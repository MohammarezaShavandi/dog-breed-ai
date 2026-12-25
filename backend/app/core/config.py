from __future__ import annotations

from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_prefix="DOGAI_", extra="ignore")

    app_name: str = "Dog Breed AI API"
    bundle_dir: Path = Path(__file__).resolve().parents[1] / "models"
    cors_origins: str = "http://localhost:5173"
    cors_origin_regex: str | None = None
    max_upload_mb: float = 8.0
    max_image_pixels: int = 40_000_000
    top_k: int = 5
    low_confidence_threshold: float = 0.5
    onnx_providers: str = "CPUExecutionProvider"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def max_upload_bytes(self) -> int:
        return int(self.max_upload_mb * 1024 * 1024)

    @property
    def provider_list(self) -> list[str]:
        return [p.strip() for p in self.onnx_providers.split(",") if p.strip()]
