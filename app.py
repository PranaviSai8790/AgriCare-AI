"""AgriCare AI - Local Flask development server for the offline-first PWA."""

from pathlib import Path
from flask import Flask, jsonify, render_template, send_from_directory

BASE_DIR = Path(__file__).resolve().parent
MODEL_DIR = BASE_DIR / "static" / "models" / "crop_disease_model"

app = Flask(
    __name__,
    static_folder="static",
    template_folder="templates",
)


@app.route("/")
def index():
    """Serve the main single-page AgriCare AI dashboard."""
    return render_template("index.html")


@app.route("/sw.js")
def service_worker():
    """Serve the Service Worker from root scope so it can control all app routes."""
    response = send_from_directory(
        app.static_folder,
        "sw.js",
        mimetype="application/javascript",
    )
    response.headers["Cache-Control"] = "no-cache"
    response.headers["Service-Worker-Allowed"] = "/"
    return response


@app.route("/manifest.json")
def manifest():
    """Serve the Web App Manifest from root."""
    return send_from_directory(
        app.static_folder,
        "manifest.json",
        mimetype="application/manifest+json",
    )


@app.route("/api/health")
def health():
    """Lightweight connectivity check endpoint used to verify local server reachability."""
    return jsonify({"status": "ok", "app": "AgriCare AI"})


@app.route("/api/model-status")
def model_status():
    """Report whether a trained Teachable Machine TensorFlow.js model is present on disk."""
    model_file = MODEL_DIR / "model.json"
    metadata_file = MODEL_DIR / "metadata.json"
    weights_files = list(MODEL_DIR.glob("*.bin")) if MODEL_DIR.exists() else []
    return jsonify(
        {
            "modelPresent": model_file.is_file(),
            "metadataPresent": metadata_file.is_file(),
            "weightsPresent": len(weights_files) > 0,
            "modelPath": "/static/models/crop_disease_model/model.json",
            "metadataPath": "/static/models/crop_disease_model/metadata.json",
        }
    )


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
