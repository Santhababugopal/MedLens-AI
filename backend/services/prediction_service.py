import torch
import torchxrayvision as xrv

DEVICE = torch.device("cpu")

print("Loading pretrained chest X-ray model...")

model = xrv.models.DenseNet(
    weights="densenet121-res224-all"
)

model = model.to(DEVICE)
model.eval()

print("Chest X-ray model loaded successfully!")


def predict_xray(image_path):

    image = xrv.utils.load_image(image_path)

    image = xrv.datasets.XRayCenterCrop()(image)
    image = xrv.datasets.XRayResizer(224)(image)

    image_tensor = torch.from_numpy(image).unsqueeze(0)
    image_tensor = image_tensor.to(DEVICE)

    with torch.no_grad():
        output = model(image_tensor)

    scores = output[0].cpu().numpy()

    results = {}

    for label, score in zip(model.pathologies, scores):
        results[label] = round(float(score), 4)

    return results