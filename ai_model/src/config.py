"""Config loading and validation (no torch import, so it is cheap and testable)."""
from __future__ import annotations

from pathlib import Path
from typing import Any

import yaml

AI_ROOT = Path(__file__).resolve().parents[1]
SUPPORTED_ARCHS = ("efficientnet_b0", "efficientnet_b1", "mobilenet_v3_large", "convnext_tiny", "resnet50")

_REQUIRED = {
    "data": ["root", "val_fraction", "num_workers"],
    "model": ["arch", "pretrained", "dropout"],
    "preprocessing": ["resize", "crop", "interpolation", "mean", "std"],
    "augmentation": ["random_resized_crop_scale", "horizontal_flip", "rotation_degrees", "color_jitter"],
    "training": ["epochs", "batch_size", "freeze_backbone_epochs", "head_lr", "backbone_lr", "weight_decay",
                 "label_smoothing", "warmup_epochs", "early_stopping_patience", "mixed_precision", "grad_clip"],
    "output": ["dir"],
}


def resolve(path: str | Path) -> Path:
    """Resolve a config path relative to the ai_model/ directory."""
    p = Path(path)
    return p if p.is_absolute() else (AI_ROOT / p)


def validate_config(cfg: dict[str, Any]) -> None:
    if "seed" not in cfg:
        raise ValueError("config: missing 'seed'")
    for section, keys in _REQUIRED.items():
        if section not in cfg:
            raise ValueError(f"config: missing section '{section}'")
        for k in keys:
            if k not in cfg[section]:
                raise ValueError(f"config: missing '{section}.{k}'")
    if cfg["model"]["arch"] not in SUPPORTED_ARCHS:
        raise ValueError(f"config: model.arch must be one of {SUPPORTED_ARCHS}")
    p = cfg["preprocessing"]
    if p["crop"] > p["resize"]:
        raise ValueError("config: preprocessing.crop must be <= preprocessing.resize")
    if p["interpolation"] not in ("bilinear", "bicubic"):
        raise ValueError("config: preprocessing.interpolation must be bilinear or bicubic")
    if not 0.0 < cfg["data"]["val_fraction"] < 0.5:
        raise ValueError("config: data.val_fraction must be in (0, 0.5)")


def load_config(path: str | Path) -> dict[str, Any]:
    with open(resolve(path), encoding="utf-8") as f:
        cfg = yaml.safe_load(f)
    validate_config(cfg)
    return cfg
