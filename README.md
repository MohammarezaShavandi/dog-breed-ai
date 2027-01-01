# PawLens: AI dog breed recognition

Upload a dog photo and a neural network ranks the most likely breeds out of 120, with its real confidence for each. Full-stack project:
a transfer-learning model, a FastAPI inference service and a React website that explains how the model was built and tested.

![CI](https://github.com/MohammadrezaShavandi/dog-breed-ai/actions/workflows/ci.yml/badge.svg)

**Live demo:** https://mohammadrezashavandi.github.io/dog-breed-ai/

The demo runs the model in the browser (ONNX Runtime Web), so photos never leave your device. Build it locally with `npm run build:pages` in `frontend/`. The FastAPI backend remains for local and Docker use.

<!-- ![Home](docs/screenshots/home.png) ![Result](docs/screenshots/detect-result.png) -->

## Features
* Drag-and-drop upload with validation, loading state and clear errors; top-5 predictions with the model's own probabilities and a low-confidence warning.
* A page for each of the 120 breeds (origin, size, temperament, what it is like to live with) and a result view that shows a reference photo of the predicted breed.
* A model page generated from the real training and evaluation artifacts: architecture, dataset, preprocessing, training curves, metrics, confusion matrix, latency, limitations. Anything not measured says "Not provided".
* SEO: per-page metadata, structured data, static HTML shells for all routes, sitemap. Animations respect "reduce motion".
* **English and Persian** (RTL) with a language toggle: English at `/`, Persian at `/fa/`, each with its own SEO metadata and `hreflang` links.
* An editable "About me" page (`frontend/src/config/profile.ts`).

## How it works
```
Browser (React + TypeScript)  --POST /api/predict-->  FastAPI  -->  preprocessing  -->  ONNX Runtime (EfficientNet-B0)
        ^                                                                                       |
        +------------------------------- JSON: top-5 breeds + probabilities  <-----------------+
Training notebook -> ai_model/keras_tools (evaluate, duplicate audit, ONNX export + parity check) -> model_report.json -> Model page
```

## The model, honestly
* Transfer learning from an ImageNet-pretrained network. The current model is **EfficientNet-B0** fine-tuned on Stanford Dogs (120 breeds). The Model page explains the network in plain language (what it is, why it fits a CPU-served web app, how it compares), and shows the **verified numbers from `model_report.json`**; anything not measured says "Not provided".
* Test accuracy from `model_report.json`: 86.7 % top-1 and 98.7 % top-5 on 3,074 images.
* It is a closed-set classifier: mixed breeds and non-dogs still get one of the 120 labels.
* The split may be random rather than the official Stanford split, and the pretrained backbone saw ImageNet (which Stanford Dogs was built from), so test accuracy is likely optimistic. The evaluation tools also audit the data for byte-identical duplicates across splits.

## Run it
* **Docker (no Python/Node install):** see [DOCKER.md](DOCKER.md).
* **Without Docker:** `ai_model/README.md` (evaluate + export the model, breed photos), `backend/README.md` (API), `frontend/README.md` (website).
* **Publish it:** [DEPLOY.md](DEPLOY.md) (GitHub, Hugging Face Space for the API, Vercel for the site).

## Repository layout
```
ai_model/   src/ (PyTorch pipeline + shared metrics/splits/report), keras_tools/ (import/evaluate/export a Keras run), breed_data/ (bilingual breed profiles + photo picker), tests/
backend/    FastAPI app (app/), tests/, Dockerfile
frontend/   React site (src/), SEO build script (scripts/)
docs/       MODEL_SELECTION.md, STATUS.md, screenshots/
```
Verification status of every part: [docs/STATUS.md](docs/STATUS.md).

## Data, licence and responsible use
* Trained on **Stanford Dogs**, built from ImageNet images; those terms limit use to non-commercial research and education. The dataset and the photos picked from it are not included in this repository. The trained model is derived from that data, so treat it the same way.
* Breed profiles were written from general knowledge and are not a substitute for a breeder or a vet. Predictions are statistical estimates.
* Add a `LICENSE` for your own code (see DEPLOY.md) and state the data restriction above next to it.

## Copyright

© 2026 Mohammadreza Shavandi. All rights reserved. See [LICENSE](LICENSE).
