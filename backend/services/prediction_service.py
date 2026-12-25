import base64
import io

import numpy as np
import torch
import torchxrayvision as xrv
from PIL import Image

DEVICE = torch.device("cpu")
GRAD_CAM_LABELS = ("Pneumonia", "Pneumothorax", "Cardiomegaly", "Effusion")

print("Loading pretrained chest X-ray model...")

model = xrv.models.DenseNet(
    weights="densenet121-res224-all"
)

model = model.to(DEVICE)
model.eval()

print("Chest X-ray model loaded successfully!")


def _prepare_image(image_path, resolution=224):
    image = xrv.utils.load_image(image_path)
    image = xrv.datasets.XRayCenterCrop()(image)
    image = xrv.datasets.XRayResizer(resolution)(image)
    return torch.from_numpy(image).unsqueeze(0).to(DEVICE)


def _format_predictions(output, pathologies=None):
    scores = output[0].detach().cpu().numpy()
    return {
        label: round(float(score), 4)
        for label, score in zip(
            model.pathologies if pathologies is None else pathologies,
            scores,
        )
    }


def predict_xray(image_path):
    image_tensor = _prepare_image(image_path)
    with torch.no_grad():
        output = model(image_tensor)

    return _format_predictions(output)


def _render_grad_cam(image_tensor, activations, gradients):
    weights = gradients.mean(dim=(2, 3), keepdim=True)
    cam = torch.relu((weights * activations).sum(dim=1))[0]
    cam = cam - cam.min()
    maximum = cam.max()
    if maximum.item() > 0:
        cam = cam / maximum

    heatmap = cam.detach().cpu().numpy()
    grayscale = image_tensor[0, 0].detach().cpu().numpy()
    grayscale = (grayscale - grayscale.min()) / max(
        float(grayscale.max() - grayscale.min()), 1e-8
    )
    grayscale = np.repeat((grayscale * 255).astype(np.uint8)[..., None], 3, axis=2)

    red = np.clip(1.5 * heatmap, 0, 1)
    green = np.clip(1.5 - np.abs(4 * heatmap - 2), 0, 1)
    blue = np.clip(1.5 * (1 - heatmap), 0, 1)
    colors = np.stack((red, green, blue), axis=2)
    colors = (colors * 255).astype(np.uint8)
    colors = np.asarray(
        Image.fromarray(colors).resize((grayscale.shape[1], grayscale.shape[0]), Image.Resampling.BILINEAR)
    )

    opacity = heatmap
    opacity = np.asarray(
        Image.fromarray((opacity * 255).astype(np.uint8)).resize(
            (grayscale.shape[1], grayscale.shape[0]), Image.Resampling.BILINEAR
        ),
        dtype=np.float32,
    )[..., None] / 255 * 0.65
    overlay = (
        grayscale.astype(np.float32) * (1 - opacity)
        + colors.astype(np.float32) * opacity
    ).clip(0, 255).astype(np.uint8)

    buffer = io.BytesIO()
    Image.fromarray(overlay).save(buffer, format="PNG")
    encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
    return f"data:image/png;base64,{encoded}"


def predict_xray_with_explanation(image_path):
    image_tensor = _prepare_image(image_path)
    activations = []

    def capture_activations(_module, _inputs, output):
        activations.append(output)

    hook = model.features.denseblock4.register_forward_hook(capture_activations)
    try:
        with torch.enable_grad():
            output = model(image_tensor)
            predictions = _format_predictions(output)
            try:
                target_label = max(
                    GRAD_CAM_LABELS,
                    key=lambda label: predictions[label],
                )
                target_index = list(model.pathologies).index(target_label)
                target_activations = activations[0]
                gradients = torch.autograd.grad(
                    output[0, target_index],
                    target_activations,
                    retain_graph=False,
                )[0]
                explanation_image = _render_grad_cam(
                    image_tensor, target_activations, gradients
                )
            except (IndexError, KeyError, OSError, RuntimeError, ValueError) as error:
                print(f"Grad-CAM generation failed: {error}")
                return predictions, None, None, str(error)
        return predictions, explanation_image, target_label, None
    finally:
        hook.remove()