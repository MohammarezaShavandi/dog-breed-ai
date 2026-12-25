"""Evaluate the best checkpoint ONCE on the held-out test split and write real metrics + plots."""
from __future__ import annotations

import argparse

import torch

from .config import load_config, resolve
from .dataset import make_loaders
from .metrics import compute_metrics, save_json
from .model import build_model, predict_probs
from .plots import plot_confusion_matrix, plot_per_class_f1
from .preprocessing import PreprocessSpec
from .report import write_report
from .splits import load_splits


def main(argv=None) -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="configs/training_config.yaml")
    ap.add_argument("--checkpoint", default=None, help="defaults to <artifacts>/checkpoints/best.pt")
    args = ap.parse_args(argv)

    cfg = load_config(args.config)
    out = resolve(cfg["output"]["dir"])
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    ckpt = torch.load(args.checkpoint or out / "checkpoints" / "best.pt", map_location=device, weights_only=True)
    splits = load_splits(out / "splits.json")
    if ckpt["class_names"] != splits.class_names:
        raise RuntimeError("Checkpoint class names differ from splits.json: refusing to evaluate.")

    spec = PreprocessSpec.from_dict(ckpt["preprocessing"])
    model = build_model(ckpt["arch"], ckpt["num_classes"], pretrained=False, dropout=ckpt["dropout"]).to(device)
    model.load_state_dict(ckpt["state_dict"])
    loader = make_loaders(cfg, splits, resolve(cfg["data"]["root"]) / "Images", spec, cfg["seed"], which=("test",))["test"]

    y_true, probs = predict_probs(model, loader, device)
    metrics = compute_metrics(y_true, probs, splits.class_names)
    metrics["checkpoint_epoch"] = int(ckpt["epoch"])
    save_json(metrics, out / "metrics" / "test_metrics.json")
    plot_confusion_matrix(metrics["confusion_matrix"], splits.class_names, out / "plots" / "confusion_matrix.png")
    plot_per_class_f1(metrics["per_class"], out / "plots" / "per_class_f1.png")
    write_report(out)
    print(f"test accuracy {metrics['accuracy']:.4f} | top3 {metrics['top3_accuracy']:.4f} | "
          f"top5 {metrics['top5_accuracy']:.4f} | macro-F1 {metrics['macro_f1']:.4f}  (n={metrics['num_samples']})")


if __name__ == "__main__":
    main()
