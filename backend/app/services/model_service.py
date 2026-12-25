"""Loads the ONNX model bundle once at startup and runs inference. Framework-free."""
from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Callable

import numpy as np

from app.core.errors import AppError, ModelNotAvailable
from app.services.image_service import PreprocessSpec

BUNDLE_FILES = ("model.onnx", "labels.json", "preprocessing.json")


@dataclass(frozen=True)
class Prediction:
    class_id: int
    breed: str
    confidence: float


def _default_session_factory(path: Path, providers: list[str]):
    import onnxruntime as ort
    available = ort.get_available_providers()
    use = [p for p in providers if p in available] or ["CPUExecutionProvider"]
    return ort.InferenceSession(str(path), providers=use)


def softmax(logits: np.ndarray) -> np.ndarray:
    z = logits - logits.max(axis=-1, keepdims=True)
    e = np.exp(z)
    return e / e.sum(axis=-1, keepdims=True)


class ModelService:
    def __init__(self, bundle_dir: Path, providers: list[str] | None = None, top_k: int = 5,
                 session_factory: Callable | None = None):
        self.bundle_dir = Path(bundle_dir)
        self.providers = providers or ["CPUExecutionProvider"]
        self.top_k = top_k
        self._factory = session_factory or _default_session_factory
        self._session = None
        self._input_name = ""
        self.class_names: list[str] = []
        self.spec: PreprocessSpec | None = None

    @property
    def ready(self) -> bool:
        return self._session is not None

    def load(self) -> None:
        missing = [f for f in BUNDLE_FILES if not (self.bundle_dir / f).exists()]
        if missing:
            raise ModelNotAvailable(f"Model bundle incomplete in {self.bundle_dir}: missing {', '.join(missing)}")
        names = json.loads((self.bundle_dir / "labels.json").read_text(encoding="utf-8"))["class_names"]
        spec = PreprocessSpec.load(self.bundle_dir / "preprocessing.json")
        session = self._factory(self.bundle_dir / "model.onnx", self.providers)
        out_dim = session.get_outputs()[0].shape[-1]
        if isinstance(out_dim, int) and out_dim != len(names):
            raise ModelNotAvailable(f"Model outputs {out_dim} classes but labels.json has {len(names)}.")
        in_dims = session.get_inputs()[0].shape[1:]
        expected = list(spec.input_shape[1:])
        if len(in_dims) == 3 and all(isinstance(d, int) for d in in_dims) and list(in_dims) != expected:
            raise ModelNotAvailable(f"Model expects input dims {list(in_dims)} but preprocessing.json describes {expected} "
                                    f"(layout {spec.layout}).")
        self.class_names, self.spec, self._session = names, spec, session
        self._input_name = session.get_inputs()[0].name
        self._session.run(None, {self._input_name: np.zeros(spec.input_shape, dtype=np.float32)})  # warm-up

    def predict(self, x: np.ndarray) -> list[Prediction]:
        if not self.ready:
            raise AppError("model_unavailable", "The model is not loaded.", 503)
        try:
            logits = self._session.run(None, {self._input_name: x})[0]
        except Exception as exc:  # noqa: BLE001
            raise AppError("inference_failed", "The model failed to process this image.", 500) from exc
        if logits.ndim != 2 or logits.shape[1] != len(self.class_names):
            raise AppError("inference_failed", "Unexpected model output shape.", 500)
        if self.spec.model_output == "probabilities":
            probs = logits.astype(np.float64)[0]  # already softmax-ed inside the model: never softmax twice
            if not np.all(np.isfinite(probs)) or probs.min() < -1e-6 or abs(probs.sum() - 1.0) > 1e-3:
                raise AppError("inference_failed", "The model returned values that are not probabilities.", 500)
            probs = probs / probs.sum()
        else:
            probs = softmax(logits.astype(np.float64))[0]
        k = min(self.top_k, len(probs))
        idx = np.argsort(-probs)[:k]
        return [Prediction(int(i), self.class_names[i], float(probs[i])) for i in idx]
