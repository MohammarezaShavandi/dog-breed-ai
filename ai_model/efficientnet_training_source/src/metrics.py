"""Evaluation metrics computed from real predictions (no torch). Nothing here is ever hand-set."""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from sklearn.metrics import confusion_matrix, precision_recall_fscore_support


def topk_accuracy(probs: np.ndarray, y_true: np.ndarray, k: int) -> float:
    k = min(k, probs.shape[1])
    topk = np.argpartition(-probs, kth=k - 1, axis=1)[:, :k]
    return float(np.mean([y_true[i] in topk[i] for i in range(len(y_true))]))


def compute_metrics(y_true, probs, class_names: list[str], topk: tuple[int, ...] = (1, 3, 5)) -> dict:
    y_true = np.asarray(y_true, dtype=int)
    probs = np.asarray(probs, dtype=np.float64)
    n_classes = len(class_names)
    if probs.shape != (len(y_true), n_classes):
        raise ValueError(f"probs shape {probs.shape} does not match ({len(y_true)}, {n_classes})")
    y_pred = probs.argmax(axis=1)
    labels = list(range(n_classes))

    out: dict = {"num_samples": int(len(y_true)), "num_classes": n_classes,
                 "accuracy": float(np.mean(y_pred == y_true))}
    for k in topk:
        if k > 1:
            out[f"top{k}_accuracy"] = topk_accuracy(probs, y_true, k)
    for avg in ("macro", "weighted"):
        p, r, f, _ = precision_recall_fscore_support(y_true, y_pred, labels=labels, average=avg, zero_division=0)
        out[f"{avg}_precision"], out[f"{avg}_recall"], out[f"{avg}_f1"] = float(p), float(r), float(f)

    p, r, f, s = precision_recall_fscore_support(y_true, y_pred, labels=labels, average=None, zero_division=0)
    out["per_class"] = [{"class_id": i, "breed": class_names[i], "precision": float(p[i]), "recall": float(r[i]),
                         "f1": float(f[i]), "support": int(s[i])} for i in labels]

    cm = confusion_matrix(y_true, y_pred, labels=labels)
    out["confusion_matrix"] = cm.tolist()
    off = cm.copy()
    np.fill_diagonal(off, 0)
    pairs = [(int(off[i, j]), i, j) for i, j in zip(*np.nonzero(off))]
    pairs.sort(reverse=True)
    out["most_confused"] = [{"true": class_names[i], "predicted": class_names[j], "count": c}
                            for c, i, j in pairs[:10]]
    out["mean_top1_confidence"] = float(probs.max(axis=1).mean())
    return out


def save_json(obj: dict, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(obj, indent=2), encoding="utf-8")
