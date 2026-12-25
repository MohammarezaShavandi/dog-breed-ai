"""Model factory: torchvision backbone + fresh classification head. Architecture is chosen in the config."""
from __future__ import annotations

import torch
from torch import nn
from torchvision import models

HEAD_PREFIX = {"efficientnet_b0": "classifier", "efficientnet_b1": "classifier", "mobilenet_v3_large": "classifier",
               "convnext_tiny": "classifier", "resnet50": "fc"}


def build_model(arch: str, num_classes: int, pretrained: bool, dropout: float) -> nn.Module:
    weights = "DEFAULT" if pretrained else None  # torchvision downloads ImageNet-1K weights on first use
    m = models.get_model(arch, weights=weights)
    if arch.startswith("efficientnet"):
        m.classifier = nn.Sequential(nn.Dropout(dropout), nn.Linear(m.classifier[1].in_features, num_classes))
    elif arch == "mobilenet_v3_large":
        m.classifier[2] = nn.Dropout(dropout)
        m.classifier[3] = nn.Linear(m.classifier[3].in_features, num_classes)
    elif arch == "convnext_tiny":
        m.classifier[2] = nn.Linear(m.classifier[2].in_features, num_classes)
    elif arch == "resnet50":
        m.fc = nn.Sequential(nn.Dropout(dropout), nn.Linear(m.fc.in_features, num_classes))
    else:
        raise ValueError(f"Unsupported arch: {arch}")
    return m


def split_params(model: nn.Module, arch: str) -> tuple[list[nn.Parameter], list[nn.Parameter]]:
    prefix = HEAD_PREFIX[arch]
    head = [p for n, p in model.named_parameters() if n.startswith(prefix + ".")]
    backbone = [p for n, p in model.named_parameters() if not n.startswith(prefix + ".")]
    return head, backbone


def count_parameters(model: nn.Module) -> tuple[int, int]:
    total = sum(p.numel() for p in model.parameters())
    trainable = sum(p.numel() for p in model.parameters() if p.requires_grad)
    return total, trainable


def set_train_mode(model: nn.Module, arch: str, backbone_frozen: bool) -> None:
    """While the backbone is frozen keep its BatchNorm statistics fixed."""
    model.train()
    if backbone_frozen:
        prefix = HEAD_PREFIX[arch]
        for name, mod in model.named_modules():
            if not name.startswith(prefix) and isinstance(mod, nn.modules.batchnorm._BatchNorm):
                mod.eval()


@torch.no_grad()
def predict_probs(model: nn.Module, loader, device: torch.device, limit_batches: int | None = None):
    """Returns (y_true, probs) as numpy arrays for a whole loader."""
    import numpy as np
    model.eval()
    ys, ps = [], []
    for i, (x, y) in enumerate(loader):
        if limit_batches and i >= limit_batches:
            break
        logits = model(x.to(device, non_blocking=True))
        ps.append(torch.softmax(logits.float(), dim=1).cpu().numpy())
        ys.append(y.numpy())
    return np.concatenate(ys), np.concatenate(ps)
