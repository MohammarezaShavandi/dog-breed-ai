import json

from fastapi import APIRouter, Request

from app.core.errors import AppError
from app.schemas.prediction import BreedItem, BreedListResponse

router = APIRouter(tags=["model"])


@router.get("/breeds", response_model=BreedListResponse)
def list_breeds(request: Request):
    """The classes the loaded model can actually predict (source of truth: labels.json)."""
    svc = request.app.state.model_service
    if not svc.ready:
        raise AppError("model_unavailable", "The AI model is not available right now.", 503)
    items = [BreedItem(class_id=i, name=n) for i, n in enumerate(svc.class_names)]
    return BreedListResponse(num_classes=len(items), breeds=items)


@router.get("/model/report")
def model_report(request: Request):
    """The generated training/evaluation report (ai_model/src/report.py). Values are never invented:
    absent sections are null and listed under `missing`."""
    path = request.app.state.settings.bundle_dir / "model_report.json"
    if not path.exists():
        raise AppError("report_not_available",
                       "No model report found. Train, evaluate and export the model first (see ai_model/README.md).", 404)
    return json.loads(path.read_text(encoding="utf-8"))
