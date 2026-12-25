from __future__ import annotations

from pydantic import BaseModel, Field


class BreedPrediction(BaseModel):
    class_id: int
    breed: str
    confidence: float = Field(ge=0.0, le=1.0)


class PredictionResponse(BaseModel):
    success: bool = True
    predicted_breed: str
    confidence: float = Field(ge=0.0, le=1.0)
    top_predictions: list[BreedPrediction]
    low_confidence: bool = Field(description="True when top-1 probability is below the configured threshold")
    low_confidence_threshold: float
    inference_time_ms: float = Field(description="Model forward pass only")


class ErrorDetail(BaseModel):
    code: str
    message: str


class ErrorResponse(BaseModel):
    success: bool = False
    error: ErrorDetail


class HealthResponse(BaseModel):
    status: str  # "ok" | "degraded"
    model_loaded: bool
    num_classes: int | None = None
    input_size: int | None = None
    detail: str | None = None


class BreedItem(BaseModel):
    class_id: int
    name: str


class BreedListResponse(BaseModel):
    num_classes: int
    breeds: list[BreedItem]
