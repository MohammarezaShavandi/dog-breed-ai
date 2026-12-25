# ai_model

## Which model is on the website?
Whatever you export last. The site reads `model_report.json` and the model bundle in `backend/app/models/`; it never hardcodes results.
* **EfficientNet-B0 trained with the PyTorch pipeline here** (`configs/training_config.yaml` has `arch: efficientnet_b0`): `python -m src.train`, `python -m src.evaluate`, `python -m src.export --to-backend ../backend/app/models`. This pipeline has been unit-tested only in its framework-free parts; the PyTorch scripts themselves have never been executed by the author, so report any error.
* **EfficientNet-B0 trained in your own notebook:** the importer in `keras_tools/` is written for the earlier MobileNetV2 notebook. Send the notebook (or `run_info`/history/metrics files) and the export format and it can be adapted. The backend only needs `model.onnx`, `labels.json` and a `preprocessing.json` that states the real preprocessing (resize/crop, normalisation, layout, whether the output is logits or probabilities).
* The Model page shows an explanation for EfficientNet-B0 (and MobileNetV2) automatically when the report's `model.arch` names it.


## Current path: your existing Keras MobileNetV2 (`keras_tools/`)
Run these with the **Python environment that has TensorFlow** (the one you used for the notebook; not the `.venv` that has PyTorch).
```powershell
python -m pip install -r keras_tools\requirements.txt
$ML = "C:\path\to\ml-folder"      # adjust

# 1. (already run for you; repeat only if the notebook/model changes) parse the notebook + .keras into artifacts/
python -m keras_tools.import_notebook_run --notebook "$ML\stanford_dogs_mobilenetv2_professional.ipynb" `
   --keras "$ML\stanford_dogs_final.keras" --classes "$ML\stanford_dogs_classes.txt" --env "python=3.12.4,tensorflow=2.21.0,keras=3.15.1"

# 2. re-evaluate on the notebook's own test split + duplicate audit
python -m keras_tools.evaluate_keras --model "$ML\stanford_dogs_final.keras" --data "$ML\images\Images" --classes "$ML\stanford_dogs_classes.txt"

# 3. export to ONNX, verify against Keras, measure latency, copy the bundle to the backend
python -m keras_tools.export_onnx --model "$ML\stanford_dogs_final.keras" --data "$ML\images\Images" --classes "$ML\stanford_dogs_classes.txt" --to-backend ..\backend\app\models
```
`--data` is the folder that directly contains the 120 breed folders.

What the tools check for you
* `evaluate_keras` rebuilds the notebook's split call for call and compares the re-computed accuracy with the number the notebook
  printed (0.6391). If they differ it says so loudly: the split was not reproduced and the metrics must not be trusted.
* It hashes every image and reports how many test images have a byte-identical twin in train/validation (your copy of the dataset does contain
  exact duplicates), and the accuracy without them.
* `export_onnx` first proves an inference-only copy equals the full model, then proves ONNX equals Keras on identical inputs, then measures
  the difference the backend's own preprocessing makes. It refuses to write the bundle if ONNX and Keras disagree.

Facts about the model that the backend relies on (read from the `.keras` config)
* input `float32` NHWC `96 x 96 x 3`, raw values 0-255; `x / 127.5 - 1` is inside the model
* the notebook resizes the whole image to 96 x 96 with `tf.image.resize` (aspect ratio not kept, no antialiasing); the backend reproduces that
* the output is already a softmax; the backend does not softmax again

Tests: `python -m unittest discover -s tests -t .` (no TensorFlow needed).

## Breed photos and profiles for the website (`breed_data/`)
```powershell
# 1. profiles (already built; rebuild after editing breeds.psv). Fails if the breed list differs from the model's labels.
python -m breed_data.build_breeds

# 2. one reference photo per breed + home-page photos, chosen from YOUR local dataset (needs only Pillow and numpy)
python -m breed_data.pick_breed_images --data "C:\path\to\ml-folder\images\Images"
```
Then open `artifacts/breed_contact_sheet.jpg`: all 120 picks on one page. The chooser scores sharpness, resolution, aspect ratio, brightness and
contrast; it cannot tell that a photo shows two dogs or a person. Fix a bad pick with `--pick golden-retriever=n02099601_1234.jpg` and rerun.
Stanford Dogs photos are fairly small, so the home-page hero will look soft; use your own high-quality photo for `hero-dog.jpg` if you can.
Licence: these photos come from ImageNet (non-commercial research and education terms). Fine for a private or portfolio demo; swap in photos you
have rights to before a wide public or commercial launch. The profiles are written from general breed knowledge and not individually verified.

## Optional, not used for this model: PyTorch pipeline (`src/train.py`, `evaluate.py`, `export.py`, ...)
A generic transfer-learning pipeline (EfficientNet-B0 default) with leakage-safe splits. It is unexecuted and kept only as an alternative if you
later want to train a higher-resolution model; see `../docs/MODEL_SELECTION.md`. The shared modules (`splits`, `metrics`, `plots`, `report`,
`onnx_utils`) are used by both paths and are unit-tested.
