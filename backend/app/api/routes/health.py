from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse

from app.schemas.prediction import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health(request: Request):
    svc = request.app.state.model_service
    if svc.ready:
        body = HealthResponse(status="ok", model_loaded=True, num_classes=len(svc.class_names),
                              input_size=svc.spec.size)
        return body
    body = HealthResponse(status="degraded", model_loaded=False,
                          detail=request.app.state.model_load_error or "Model not loaded.")
    return JSONResponse(status_code=503, content=body.model_dump())
