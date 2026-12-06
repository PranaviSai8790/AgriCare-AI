# Crop Disease Teachable Machine Model Directory

AgriCare AI runs AI inference **100% locally in the browser** using the local TensorFlow.js (`/static/vendor/tf.min.js`) and Teachable Machine Image (`/static/vendor/teachablemachine-image.min.js`) libraries, and **never generates fake predictions** when no trained model is present.

## Required Files (Google Teachable Machine TensorFlow.js Export)

Export your Image Project from Google Teachable Machine using **Export Model → TensorFlow.js → Download**, then extract these files into `static/models/crop_disease_model/`:

1. `model.json` — Model topology and weight manifest.
2. `metadata.json` — Teachable Machine class labels and `imageSize` metadata.
3. `weights.bin` (or any `.bin` weight shards listed in `model.json`).

## Recommended Class Label Naming

For best automatic Crop + Disease identification and multilingual guidance (English, Telugu, Hindi), name your classes in Teachable Machine using formats such as:

- `Tomato___Early_blight` or `Tomato Early Blight`
- `Tomato___Late_blight`
- `Tomato___healthy`
- `Rice___Blast` or `Paddy - Leaf Blast`
- `Chilli___Leaf_Curl`
- `Potato___Late_blight`
- `Groundnut___Tikka_Leaf_Spot`

Any custom class names from `metadata.json` are also supported and displayed directly from the model output.
