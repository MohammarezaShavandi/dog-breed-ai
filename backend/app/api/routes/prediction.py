import time

from fastapi import APIRouter, File, Request, UploadFile

from app.core.errors import AppError
from app.schemas.prediction import BreedPrediction, ErrorResponse, PredictionResponse
from app.services.image_service import decode_image, preprocess

router = APIRouter(tags=["prediction"])

_ERRORS = {code: {"model": ErrorResponse} for code in (400, 413, 415, 422, 500, 503)}


@router.post("/predict", response_model=PredictionResponse, responses=_ERRORS)
def predict(request: Request, file: UploadFile = File(...)):
    """Classify one dog photo. Sync handler: FastAPI runs it in a worker thread, so CPU inference
    does not block the event loop."""
    settings, svc = request.app.state.settings, request.app.state.model_service
    if not svc.ready:
        raise AppError("model_unavailable", "The AI model is not available right now. Try again later.", 503)

    data = file.file.read(settings.max_upload_bytes + 1)
    if len(data) > settings.max_upload_bytes:
        raise AppError("file_too_large", f"The file is larger than {settings.max_upload_mb:g} MB.", 413)

    img = decode_image(data, max_pixels=settings.max_image_pixels)
    x = preprocess(img, svc.spec)

    t0 = time.perf_counter()
    preds = svc.predict(x)
    elapsed_ms = (time.perf_counter() - t0) * 1000

    top = preds[0]
    return PredictionResponse(
        predicted_breed=top.breed,
        confidence=top.confidence,
        top_predictions=[BreedPrediction(class_id=p.class_id, breed=p.breed, confidence=p.confidence) for p in preds],
        low_confidence=top.confidence < settings.low_confidence_threshold,
        low_confidence_threshold=settings.low_confidence_threshold,
        inference_time_ms=round(elapsed_ms, 2),
    )
