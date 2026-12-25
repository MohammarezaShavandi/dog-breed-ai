"""ONNX Runtime helpers without any torch/tensorflow dependency."""
from __future__ import annotations

import os
import platform
import statistics
import time
from pathlib import Path

import numpy as np


def session(path: Path):
    import onnxruntime as ort
    return ort.InferenceSession(str(path), providers=["CPUExecutionProvider"])


def softmax(z: np.ndarray) -> np.ndarray:
    z = z - z.max(axis=1, keepdims=True)
    e = np.exp(z)
    return e / e.sum(axis=1, keepdims=True)


def benchmark_latency(path: Path, input_shape: tuple[int, ...], runs: int = 100, warmup: int = 10) -> dict:
    """Median/mean/p95 of ONNX Runtime forward passes for batch size 1 (excludes decoding and preprocessing)."""
    sess = session(path)
    name = sess.get_inputs()[0].name
    x = np.random.default_rng(0).uniform(0, 1, size=input_shape).astype(np.float32)
    for _ in range(warmup):
        sess.run(None, {name: x})
    times = []
    for _ in range(runs):
        t = time.perf_counter()
        sess.run(None, {name: x})
        times.append((time.perf_counter() - t) * 1000)
    times.sort()
    return {"model_file": path.name, "size_mb": round(path.stat().st_size / 1e6, 2), "batch_size": 1, "runs": runs,
            "mean_ms": round(statistics.mean(times), 2), "p50_ms": round(times[len(times) // 2], 2),
            "p95_ms": round(times[int(len(times) * 0.95) - 1], 2),
            "scope": "ONNX Runtime forward pass only (excludes decoding/preprocessing)",
            "hardware": {"cpu_count": os.cpu_count(), "platform": platform.platform(), "processor": platform.processor()}}
