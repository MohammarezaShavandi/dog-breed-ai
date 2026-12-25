"""Export the best checkpoint to ONNX, verify parity with PyTorch, benchmark CPU latency and build the
deployment bundle (model.onnx + labels.json + preprocessing.json [+ report + plots]).

    python -m src.export                                  # writes artifacts/export/
    python -m src.export --quantize                       # also tries int8 dynamic quantization and MEASURES the trade-off
    python -m src.export --to-backend ../backend/app/models

The float32 model is bundled unless --use-quantized is given; quantization is never assumed to be "free".
"""
from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path

import numpy as np
import torch

from .config import load_config, resolve
from .metrics import save_json
from .onnx_utils import benchmark_latency as _bench
from .onnx_utils import session as _session
from .onnx_utils import softmax as _softmax
from .model import build_model
from .preprocessing import PreprocessSpec, load_rgb, preprocess_image
from .report import write_report
from .splits import load_splits


def export_onnx(model: torch.nn.Module, crop: int, path: Path, opset: int = 17) -> None:
    model.eval()
    dummy = torch.randn(1, 3, crop, crop)
    kwargs = dict(input_names=["input"], output_names=["logits"], opset_version=opset, do_constant_folding=True,
                  dynamic_axes={"input": {0: "batch"}, "logits": {0: "batch"}})
    try:
        torch.onnx.export(model.cpu(), dummy, str(path), dynamo=False, **kwargs)  # torch >= 2.5
    except TypeError:
        torch.onnx.export(model.cpu(), dummy, str(path), **kwargs)


def load_batch(images_dir: Path, samples, spec: PreprocessSpec, n: int):
    rng = np.random.default_rng(0)
    pick = rng.choice(len(samples), size=min(n, len(samples)), replace=False)
    x = np.stack([preprocess_image(load_rgb(images_dir / samples[i][0]), spec) for i in pick])
    y = np.array([samples[i][1] for i in pick])
    return x, y


def parity_check(model, onnx_path: Path, x: np.ndarray) -> dict:
    with torch.no_grad():
        ref = torch.softmax(model.cpu().eval()(torch.from_numpy(x)), dim=1).numpy()
    sess = _session(onnx_path)
    got = _softmax(sess.run(None, {sess.get_inputs()[0].name: x})[0])
    return {"num_images": int(len(x)), "max_abs_prob_diff": float(np.abs(ref - got).max()),
            "argmax_agreement": float((ref.argmax(1) == got.argmax(1)).mean())}


def try_quantize(src: Path, dst: Path, x_val: np.ndarray, y_val: np.ndarray) -> dict:
    """Dynamic int8 quantization, judged on VALIDATION images (never the test set)."""
    try:
        from onnxruntime.quantization import QuantType, quantize_dynamic
        quantize_dynamic(str(src), str(dst), weight_type=QuantType.QUInt8)
        acc = {}
        for tag, p in (("float32", src), ("int8", dst)):
            s = _session(p)
            logits = s.run(None, {s.get_inputs()[0].name: x_val})[0]
            acc[tag] = float((logits.argmax(1) == y_val).mean())
        return {"status": "ok", "val_images": int(len(y_val)), "val_accuracy": acc,
                "benchmark_float32": _bench(src, x_val.shape),
                "benchmark_int8": _bench(dst, x_val.shape)}
    except Exception as exc:  # noqa: BLE001 - optional step; report instead of failing the export
        return {"status": "failed", "error": f"{type(exc).__name__}: {exc}"}


def main(argv=None) -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="configs/training_config.yaml")
    ap.add_argument("--checkpoint", default=None)
    ap.add_argument("--opset", type=int, default=17)
    ap.add_argument("--quantize", action="store_true")
    ap.add_argument("--use-quantized", action="store_true", help="bundle the int8 model instead of float32")
    ap.add_argument("--to-backend", default=None, help="copy the bundle to this directory (e.g. ../backend/app/models)")
    args = ap.parse_args(argv)

    cfg = load_config(args.config)
    out = resolve(cfg["output"]["dir"])
    ckpt = torch.load(args.checkpoint or out / "checkpoints" / "best.pt", map_location="cpu", weights_only=True)
    spec = PreprocessSpec.from_dict(ckpt["preprocessing"])
    splits = load_splits(out / "splits.json")
    model = build_model(ckpt["arch"], ckpt["num_classes"], pretrained=False, dropout=ckpt["dropout"])
    model.load_state_dict(ckpt["state_dict"])

    bundle = out / "export"
    bundle.mkdir(parents=True, exist_ok=True)
    onnx_path = bundle / "model.fp32.onnx"
    export_onnx(model, spec.crop, onnx_path, args.opset)
    x_val, y_val = load_batch(resolve(cfg["data"]["root"]) / "Images", splits.val, spec, 64)

    export_report = {"onnx_opset": args.opset, "parity_vs_pytorch": parity_check(model, onnx_path, x_val)}
    final_path = onnx_path
    if args.quantize:
        q_path = bundle / "model.int8.onnx"
        export_report["quantization"] = try_quantize(onnx_path, q_path, x_val, y_val)
        if args.use_quantized and export_report["quantization"]["status"] == "ok":
            final_path = q_path
    export_report["bundled_model"] = final_path.name  # copied to export/model.onnx
    bench = _bench(final_path, (1, 3, spec.crop, spec.crop))
    save_json(bench, out / "metrics" / "inference_benchmark.json")
    save_json(export_report, out / "metrics" / "export_report.json")

    spec.save(bundle / "preprocessing.json")
    shutil.copy(out / "labels.json", bundle / "labels.json")
    shutil.copy(final_path, bundle / "model.onnx")  # the file the backend loads
    report = write_report(out)
    print(json.dumps({"parity": export_report["parity_vs_pytorch"], "latency_ms_mean": bench["mean_ms"],
                      "size_mb": bench["size_mb"], "report_status": report["status"]}, indent=2))

    if args.to_backend:
        dst = resolve(args.to_backend)
        dst.mkdir(parents=True, exist_ok=True)
        for f in ("model.onnx", "labels.json", "preprocessing.json"):
            shutil.copy(bundle / f, dst / f)
        shutil.copy(out / "reports" / "model_report.json", dst / "model_report.json")
        if (out / "plots").exists():
            shutil.copytree(out / "plots", dst / "plots", dirs_exist_ok=True)
        print(f"bundle copied to {dst}")


if __name__ == "__main__":
    main()
