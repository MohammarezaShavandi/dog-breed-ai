"""Command-line prediction for a single image (sanity check before wiring the API).

    python -m src.predict photo.jpg --checkpoint artifacts/checkpoints/best.pt
    python -m src.predict photo.jpg --onnx-dir artifacts/export
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np

from .preprocessing import PreprocessSpec, load_rgb, preprocess_image


def top_k(probs: np.ndarray, names: list[str], k: int) -> list[dict]:
    idx = np.argsort(-probs)[:k]
    return [{"breed": names[i], "class_id": int(i), "confidence": float(probs[i])} for i in idx]


def predict_checkpoint(image: Path, ckpt_path: Path, k: int) -> list[dict]:
    import torch
    from .model import build_model
    ckpt = torch.load(ckpt_path, map_location="cpu", weights_only=True)
    spec = PreprocessSpec.from_dict(ckpt["preprocessing"])
    model = build_model(ckpt["arch"], ckpt["num_classes"], pretrained=False, dropout=ckpt["dropout"])
    model.load_state_dict(ckpt["state_dict"])
    model.eval()
    x = torch.from_numpy(preprocess_image(load_rgb(image), spec))[None]
    with torch.no_grad():
        probs = torch.softmax(model(x), dim=1)[0].numpy()
    return top_k(probs, ckpt["class_names"], k)


def predict_onnx(image: Path, bundle: Path, k: int) -> list[dict]:
    import onnxruntime as ort
    spec = PreprocessSpec.load(bundle / "preprocessing.json")
    names = json.loads((bundle / "labels.json").read_text(encoding="utf-8"))["class_names"]
    sess = ort.InferenceSession(str(bundle / "model.onnx"), providers=["CPUExecutionProvider"])
    x = preprocess_image(load_rgb(image), spec)[None]
    logits = sess.run(None, {sess.get_inputs()[0].name: x})[0][0]
    e = np.exp(logits - logits.max())
    return top_k(e / e.sum(), names, k)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("image", type=Path)
    ap.add_argument("--checkpoint", type=Path)
    ap.add_argument("--onnx-dir", type=Path)
    ap.add_argument("--top-k", type=int, default=5)
    a = ap.parse_args()
    if bool(a.checkpoint) == bool(a.onnx_dir):
        ap.error("provide exactly one of --checkpoint or --onnx-dir")
    res = predict_checkpoint(a.image, a.checkpoint, a.top_k) if a.checkpoint else predict_onnx(a.image, a.onnx_dir, a.top_k)
    print(json.dumps(res, indent=2))


if __name__ == "__main__":
    main()
