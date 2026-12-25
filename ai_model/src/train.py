"""Train the breed classifier. Never touches the test split (see evaluate.py).

Run from ai_model/:   python -m src.train --config configs/training_config.yaml
Quick wiring check:   python -m src.train --epochs 1 --limit-batches 5   (marked as a limited run in the report)
"""
from __future__ import annotations

import argparse
import json
import math
import platform
import random
import time
from pathlib import Path

import numpy as np
import torch
import torchvision
from torch import nn

from .config import load_config, resolve
from .dataset import make_loaders
from .model import build_model, count_parameters, set_train_mode, split_params
from .plots import plot_class_distribution, plot_training_curves
from .preprocessing import PreprocessSpec
from .report import write_report
from .splits import (assert_no_content_duplicates, build_splits, save_labels, save_splits)


def seed_everything(seed: int) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)


def make_scheduler(optimizer, total_steps: int, warmup_steps: int):
    def lr_lambda(step: int) -> float:
        if step < warmup_steps:
            return (step + 1) / max(1, warmup_steps)
        progress = (step - warmup_steps) / max(1, total_steps - warmup_steps)
        return max(0.01, 0.5 * (1.0 + math.cos(math.pi * progress)))
    return torch.optim.lr_scheduler.LambdaLR(optimizer, lr_lambda)


def run_epoch(model, loader, criterion, device, train: bool, optimizer=None, scheduler=None, scaler=None,
              amp=False, grad_clip=0.0, limit_batches=None):
    total_loss, correct, seen = 0.0, 0, 0
    for i, (x, y) in enumerate(loader):
        if limit_batches and i >= limit_batches:
            break
        x, y = x.to(device, non_blocking=True), y.to(device, non_blocking=True)
        with torch.set_grad_enabled(train):
            with torch.autocast(device_type=device.type, dtype=torch.float16, enabled=amp):
                logits = model(x)
                loss = criterion(logits, y)
        if train:
            optimizer.zero_grad(set_to_none=True)
            scaler.scale(loss).backward()
            if grad_clip > 0:
                scaler.unscale_(optimizer)
                nn.utils.clip_grad_norm_(model.parameters(), grad_clip)
            scaler.step(optimizer)
            scaler.update()
            scheduler.step()
        total_loss += loss.item() * x.size(0)
        correct += (logits.argmax(1) == y).sum().item()
        seen += x.size(0)
    return total_loss / max(seen, 1), correct / max(seen, 1)


def main(argv=None) -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--config", default="configs/training_config.yaml")
    ap.add_argument("--epochs", type=int, default=None, help="override training.epochs")
    ap.add_argument("--limit-batches", type=int, default=None, help="smoke test: batches per epoch")
    args = ap.parse_args(argv)

    cfg = load_config(args.config)
    if args.epochs:
        cfg["training"]["epochs"] = args.epochs
    tc, seed = cfg["training"], cfg["seed"]
    seed_everything(seed)
    out = resolve(cfg["output"]["dir"])
    for sub in ("checkpoints", "metrics", "plots", "reports", "export"):
        (out / sub).mkdir(parents=True, exist_ok=True)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    amp = bool(tc["mixed_precision"]) and device.type == "cuda"

    # ---- data, leakage checks, reproducible splits ----
    root = resolve(cfg["data"]["root"])
    splits = build_splits(root, cfg["data"]["val_fraction"], seed,
                          dedupe=cfg["data"].get("drop_exact_duplicates", True))
    if splits.removed_duplicates:
        print(f"removed {splits.removed_duplicates} byte-identical duplicate images before splitting")
    if cfg["data"].get("check_content_duplicates", False):
        n = assert_no_content_duplicates(splits, root / "Images")
        print(f"content-duplicate check passed on {n} files")
    save_splits(splits, out / "splits.json")
    save_labels(splits, out / "labels.json")
    summary = splits.summary()
    (out / "metrics" / "splits_summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    plot_class_distribution(summary, out / "plots" / "class_distribution.png")
    print({k: v["num_images"] for k, v in summary["splits"].items()}, "classes:", summary["num_classes"])

    spec = PreprocessSpec.from_dict(cfg["preprocessing"])
    spec.save(out / "preprocessing.json")
    loaders = make_loaders(cfg, splits, root / "Images", spec, seed, which=("train", "val"))

    # ---- model / optimizer ----
    arch = cfg["model"]["arch"]
    model = build_model(arch, len(splits.class_names), cfg["model"]["pretrained"], cfg["model"]["dropout"]).to(device)
    n_params, _ = count_parameters(model)
    head, backbone = split_params(model, arch)
    optimizer = torch.optim.AdamW([{"params": head, "lr": tc["head_lr"]},
                                   {"params": backbone, "lr": tc["backbone_lr"]}], weight_decay=tc["weight_decay"])
    criterion = nn.CrossEntropyLoss(label_smoothing=tc["label_smoothing"])
    steps_per_epoch = min(len(loaders["train"]), args.limit_batches or 10**9)
    scheduler = make_scheduler(optimizer, tc["epochs"] * steps_per_epoch, tc["warmup_epochs"] * steps_per_epoch)
    scaler = torch.amp.GradScaler("cuda", enabled=amp)

    history = {k: [] for k in ("train_loss", "train_acc", "val_loss", "val_acc", "lr")}
    best_acc, best_epoch, bad_epochs, early_stopped = -1.0, 0, 0, False
    t0 = time.time()
    for epoch in range(1, tc["epochs"] + 1):
        frozen = epoch <= tc["freeze_backbone_epochs"]
        for p in backbone:
            p.requires_grad = not frozen
        set_train_mode(model, arch, frozen)
        tr_loss, tr_acc = run_epoch(model, loaders["train"], criterion, device, True, optimizer, scheduler, scaler,
                                    amp, tc["grad_clip"], args.limit_batches)
        model.eval()
        va_loss, va_acc = run_epoch(model, loaders["val"], criterion, device, False, amp=amp,
                                    limit_batches=args.limit_batches)
        for k, v in zip(history, (tr_loss, tr_acc, va_loss, va_acc, optimizer.param_groups[0]["lr"])):
            history[k].append(float(v))
        print(f"epoch {epoch:02d}/{tc['epochs']}  train {tr_loss:.4f}/{tr_acc:.4f}  val {va_loss:.4f}/{va_acc:.4f}"
              f"{'  [backbone frozen]' if frozen else ''}")

        ckpt = {"state_dict": model.state_dict(), "arch": arch, "num_classes": len(splits.class_names),
                "dropout": cfg["model"]["dropout"], "class_names": splits.class_names,
                "preprocessing": spec.to_dict(), "epoch": epoch, "val_acc": va_acc, "val_loss": va_loss}
        torch.save(ckpt, out / "checkpoints" / "last.pt")
        if va_acc > best_acc:
            best_acc, best_epoch, bad_epochs = va_acc, epoch, 0
            torch.save(ckpt, out / "checkpoints" / "best.pt")
        else:
            bad_epochs += 1
        (out / "metrics" / "history.json").write_text(json.dumps(history, indent=2), encoding="utf-8")
        if bad_epochs >= tc["early_stopping_patience"]:
            early_stopped = True
            print(f"early stopping at epoch {epoch} (best epoch {best_epoch})")
            break

    plot_training_curves(history, out / "plots")
    total, trainable_after = count_parameters(model)
    run_info = {
        "model": {"arch": arch, "pretrained_weights": "torchvision ImageNet-1K (DEFAULT)" if cfg["model"]["pretrained"] else None,
                  "num_parameters": total, "dropout": cfg["model"]["dropout"], "num_classes": len(splits.class_names)},
        "preprocessing": spec.to_dict(), "augmentation": cfg["augmentation"],
        "training": {"epochs_configured": tc["epochs"], "epochs_run": len(history["train_loss"]),
                     "best_epoch": best_epoch, "best_val_accuracy": best_acc, "early_stopped": early_stopped,
                     "batch_size": tc["batch_size"], "optimizer": "AdamW", "weight_decay": tc["weight_decay"],
                     "head_lr": tc["head_lr"], "backbone_lr": tc["backbone_lr"], "scheduler": "linear warmup + cosine (per step)",
                     "warmup_epochs": tc["warmup_epochs"], "freeze_backbone_epochs": tc["freeze_backbone_epochs"],
                     "loss": f"CrossEntropy(label_smoothing={tc['label_smoothing']})", "mixed_precision": amp,
                     "grad_clip": tc["grad_clip"], "seed": seed, "duration_seconds": round(time.time() - t0, 1),
                     "limit_batches": args.limit_batches, "device": str(device)},
        "environment": {"python": platform.python_version(), "torch": torch.__version__,
                        "torchvision": torchvision.__version__,
                        "gpu": torch.cuda.get_device_name(0) if device.type == "cuda" else None},
    }
    (out / "metrics" / "run_info.json").write_text(json.dumps(run_info, indent=2), encoding="utf-8")
    write_report(out)
    print(f"done. best val acc {best_acc:.4f} at epoch {best_epoch}. Next: python -m src.evaluate")


if __name__ == "__main__":
    main()
