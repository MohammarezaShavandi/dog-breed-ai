from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from app.api.routes import health, model_info, prediction
from app.core.config import Settings
from app.core.errors import AppError, ModelNotAvailable
from app.services.model_service import ModelService

log = logging.getLogger("dogai")


def _error(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=status, content={"success": False, "error": {"code": code, "message": message}})


def create_app(settings: Settings | None = None, model_service: ModelService | None = None) -> FastAPI:
    settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        svc = model_service or ModelService(settings.bundle_dir, settings.provider_list, settings.top_k)
        app.state.model_load_error = None
        try:
            if not svc.ready:
                svc.load()  # once, at startup
            log.info("Model loaded: %d classes", len(svc.class_names))
        except ModelNotAvailable as exc:
            app.state.model_load_error = str(exc)
            log.error("Model not loaded: %s", exc)
        app.state.model_service = svc
        yield

    app = FastAPI(title=settings.app_name, version="1.0.0", lifespan=lifespan, docs_url="/api/docs",
                  redoc_url=None, openapi_url="/api/openapi.json")
    app.state.settings = settings

    @app.middleware("http")
    async def reject_oversized_body(request: Request, call_next):
        length = request.headers.get("content-length")
        if request.method == "POST" and length and length.isdigit() and int(length) > settings.max_upload_bytes + 1_048_576:
            return _error(413, "file_too_large", f"The file is larger than {settings.max_upload_mb:g} MB.")
        return await call_next(request)

    # Added last => outermost, so even early rejections (413) carry CORS headers the browser can read.
    app.add_middleware(CORSMiddleware, allow_origins=settings.cors_origin_list,
                       allow_origin_regex=settings.cors_origin_regex or None, allow_credentials=False,
                       allow_methods=["GET", "POST", "OPTIONS"], allow_headers=["Content-Type"])

    @app.exception_handler(AppError)
    async def app_error_handler(_: Request, exc: AppError):
        return _error(exc.status_code, exc.code, exc.message)

    @app.exception_handler(RequestValidationError)
    async def validation_handler(_: Request, exc: RequestValidationError):
        return _error(422, "invalid_request", "Send the image as multipart form data in a field named 'file'.")

    @app.exception_handler(Exception)
    async def unhandled(_: Request, exc: Exception):
        log.exception("Unhandled error")
        return _error(500, "internal_error", "Something went wrong on the server.")

    app.include_router(health.router, prefix="/api")
    app.include_router(prediction.router, prefix="/api")
    app.include_router(model_info.router, prefix="/api")
    app.mount("/api/model/plots", StaticFiles(directory=settings.bundle_dir / "plots", check_dir=False), name="plots")
    return app


app = create_app()
