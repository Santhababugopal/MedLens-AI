
from flask import Flask, jsonify, request
from flask_cors import CORS
from PIL import Image
from werkzeug.utils import secure_filename
import os
import uuid
from services.prediction_service import predict_xray_with_explanation

app = Flask(__name__)

CORS(app)

UPLOAD_FOLDER = "uploads"

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png"}

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER
app.config["MAX_CONTENT_LENGTH"] = 15 * 1024 * 1024


def allowed_file(filename):
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS
    )


@app.route("/")
def home():
    return jsonify({
        "project": "MedLens AI",
        "message": "Backend server is running",
        "status": "success"
    })


@app.route("/api/health")
def health():
    return jsonify({
        "backend": "online",
        "ai_model": "loaded",
        "status": "success"
    })


@app.route("/api/upload", methods=["POST"])
def upload_xray():

    if "image" not in request.files:
        return jsonify({
            "error": "No image file received"
        }), 400

    file = request.files["image"]

    if file.filename == "":
        return jsonify({
            "error": "No file selected"
        }), 400

    if not allowed_file(file.filename):
        return jsonify({
            "error": "Only JPG, JPEG and PNG files are allowed"
        }), 400

    try:
        image = Image.open(file.stream).convert("RGB")

        scan_id = str(uuid.uuid4())

        filename = secure_filename(file.filename)

        saved_name = scan_id + "_" + filename

        filepath = os.path.join(
            app.config["UPLOAD_FOLDER"],
            saved_name
        )

        image.save(filepath)

        return jsonify({
            "status": "success",
            "message": "X-ray uploaded successfully",
            "scan_id": scan_id,
            "filename": saved_name,
            "image_width": image.width,
            "image_height": image.height
        }), 200

    except Exception as e:
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 400


@app.errorhandler(413)
def file_too_large(error):
    return jsonify({
        "status": "error",
        "message": "Image exceeds the 15 MB limit"
    }), 413


def _save_prediction_image():
    if "image" not in request.files:
        return None, (jsonify({
            "status": "error",
            "message": "No image uploaded"
        }), 400)

    image = request.files["image"]

    if image.filename == "":
        return None, (jsonify({
            "status": "error",
            "message": "No image selected"
        }), 400)

    if not allowed_file(image.filename):
        return None, (jsonify({
            "status": "error",
            "message": "Only JPG, JPEG and PNG files are allowed"
        }), 400)

    filename = secure_filename(image.filename)
    if not filename:
        return None, (jsonify({
            "status": "error",
            "message": "Invalid image filename"
        }), 400)

    upload_folder = os.path.join(
        os.path.dirname(os.path.abspath(__file__)),
        "uploads"
    )
    os.makedirs(upload_folder, exist_ok=True)
    image_path = os.path.join(upload_folder, f"{uuid.uuid4().hex}_{filename}")
    image.save(image_path)
    return image_path, None


@app.route("/api/predict", methods=["POST"])
def predict():
    try:
        image_path, upload_error = _save_prediction_image()
        if upload_error:
            return upload_error

        (
            predictions,
            explanation_image,
            explanation_label,
            explanation_error,
        ) = predict_xray_with_explanation(image_path)

        return jsonify({
            "status": "success",
            "message": "AI prediction completed",
            "predictions": predictions,
            "explanation_image": explanation_image,
            "explanation_label": explanation_label,
            "explanation_error": explanation_error,
            "disclaimer": "Research prototype only - not a medical diagnosis"
        })

    except Exception as e:
        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 5000)),
        debug=False,
        use_reloader=False
    )