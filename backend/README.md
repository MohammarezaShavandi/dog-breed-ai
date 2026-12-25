# Backend: FastAPI + ONNX Runtime

Serves the exported model. The model is loaded **once at startup** (`lifespan` in `app/main.py`); requests only
run the forward pass. No PyTorch is needed at runtime.

## Run locally
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# the bundle in app/models/ (model.onnx, labels.json, preprocessing.json, model_report.json, plots/) is written by
#   cd ../ai_model && python -m keras_tools.export_onnx ... --to-backend ../backend/app/models   (see ai_model/README.md)
uvicorn app.main:app --reload --port 8000        # docs: http://localhost:8000/api/docs
```
Without a bundle the server still starts: `/api/health` returns 503 `degraded` and `/api/predict` returns 503
`model_unavailable`. It never invents a prediction.

## Layout
```
app/main.py                 app factory, CORS, error envelope, startup model load
app/api/routes/             health.py, prediction.py, model_info.py
app/services/               model_service.py (ONNX session, softmax, top-k), image_service.py (validate, decode, preprocess)
app/schemas/prediction.py   Pydantic models
app/core/                   config.py (env settings), errors.py
app/models/                 model bundle (git-ignored except .gitkeep unless you choose to commit model.onnx)
```

## API
All errors share one shape: `{"success": false, "error": {"code": "...", "message": "..."}}`.

| Method & path | Purpose |
|---|---|
| `GET /api/health` | 200 `{"status":"ok","model_loaded":true,"num_classes":N,"input_size":S}`; 503 `{"status":"degraded","model_loaded":false,"detail":...}` |
| `POST /api/predict` | multipart field `file` (JPG/PNG/WEBP, default max 8 MB) |
| `GET /api/breeds` | classes the loaded model can predict (from `labels.json`) |
| `GET /api/model/report` | generated training/evaluation report; 404 `report_not_available` if absent |
| `GET /api/model/plots/<file>.png` | report figures |

`POST /api/predict` 200 response (structure only; values come from inference):
```json
{ "success": true, "predicted_breed": "...", "confidence": 0.0,
  "top_predictions": [{"class_id": 0, "breed": "...", "confidence": 0.0}],
  "low_confidence": false, "low_confidence_threshold": 0.5, "inference_time_ms": 0.0 }
```
`confidence` values are the model's output probabilities (for the Keras model the softmax is inside the network and is not applied twice). `low_confidence` is a configurable policy flag
(`DOGAI_LOW_CONFIDENCE_THRESHOLD`), not a calibrated metric.

| Status | `error.code` | When |
|---|---|---|
| 400 | `empty_file`, `corrupt_image` | zero bytes; truncated/undecodable image |
| 413 | `file_too_large` | above `DOGAI_MAX_UPLOAD_MB` |
| 415 | `unsupported_format` | not JPEG/PNG/WEBP (GIF, BMP, PDF, ...) |
| 422 | `invalid_request`, `image_too_small`, `image_dimensions_too_large` | missing `file` field; side < 32 px; > `DOGAI_MAX_IMAGE_PIXELS` |
| 500 | `inference_failed`, `internal_error` | model error; unexpected error (details are logged, not returned) |
| 503 | `model_unavailable` | bundle missing or not loaded |

CORS: only origins listed in `DOGAI_CORS_ORIGINS` (plus the optional regex for preview URLs); no credentials; GET/POST only.

## Tests
```bash
python -m unittest discover -s tests -t .      # service tests need only numpy, Pillow, onnxruntime
pip install httpx                              # additionally enables tests/test_routes.py (needs fastapi)
```

## Deployment (not yet exercised, see root README status)
- **Hugging Face Spaces (Docker SDK):** use `Dockerfile` (port 7860). Free CPU hardware is enough for a ~21 MB
  EfficientNet-B0 ONNX in principle; verify memory and latency with the numbers `export` measured.
- **Render (web service):** root dir `backend`, build `pip install -r requirements.txt`, start
  `uvicorn app.main:app --host 0.0.0.0 --port $PORT`, set the `DOGAI_*` variables. Check the plan's RAM limit
  against actual usage before relying on a free instance.
- Commit `app/models/model.onnx` (small model) or download it at build time from external storage; use Git LFS above ~50 MB.
- Neither platform is assumed to have a GPU; the default provider is `CPUExecutionProvider`.
