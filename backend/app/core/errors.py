"""Framework-free application errors, mapped to HTTP responses in main.py."""
from __future__ import annotations


class AppError(Exception):
    def __init__(self, code: str, message: str, status_code: int = 400):
        super().__init__(message)
        self.code, self.message, self.status_code = code, message, status_code


class ModelNotAvailable(Exception):
    """Raised while loading the model bundle (missing/inconsistent files)."""
