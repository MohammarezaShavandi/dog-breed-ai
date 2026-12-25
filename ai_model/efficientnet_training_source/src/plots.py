"""Matplotlib figures for the website's model-report page (headless backend)."""
from __future__ import annotations

from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402

NAVY, AMBER, GREEN, GRAY = "#1B2438", "#E39A2D", "#4F8A64", "#8A8F98"


def plot_training_curves(history: dict, out_dir: Path, boundaries: list[int] | None = None) -> dict[str, str]:
    out_dir.mkdir(parents=True, exist_ok=True)
    epochs = range(1, len(history["train_loss"]) + 1)
    paths = {}
    for key, title, ylabel in (("loss", "Training and validation loss", "Loss"),
                               ("acc", "Training and validation accuracy", "Accuracy")):
        fig, ax = plt.subplots(figsize=(6.4, 3.8), dpi=140)
        ax.plot(epochs, history[f"train_{key}"], color=NAVY, marker="o", ms=3, label="train")
        ax.plot(epochs, history[f"val_{key}"], color=AMBER, marker="o", ms=3, label="validation")
        for b in boundaries or []:
            ax.axvline(b + 0.5, color=GRAY, ls="--", lw=1)
        ax.set(title=title, xlabel="Epoch", ylabel=ylabel)
        ax.grid(alpha=0.25)
        ax.legend(frameon=False)
        fig.tight_layout()
        p = out_dir / f"{key}_curve.png"
        fig.savefig(p)
        plt.close(fig)
        paths[f"{key}_curve"] = p.name
    return paths


def plot_confusion_matrix(cm, class_names: list[str], path: Path, max_labels: int = 40) -> None:
    cm = np.asarray(cm, dtype=float)
    norm = cm / np.maximum(cm.sum(axis=1, keepdims=True), 1)
    n = len(class_names)
    fig, ax = plt.subplots(figsize=(9, 8), dpi=140)
    im = ax.imshow(norm, cmap="Blues", vmin=0, vmax=1)
    ax.set(title="Confusion matrix (row-normalized, test set)", xlabel="Predicted class", ylabel="True class")
    if n <= max_labels:
        ax.set_xticks(range(n), class_names, rotation=90, fontsize=6)
        ax.set_yticks(range(n), class_names, fontsize=6)
    fig.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
    fig.tight_layout()
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(path)
    plt.close(fig)


def plot_per_class_f1(per_class: list[dict], path: Path, n: int = 15) -> None:
    ranked = sorted(per_class, key=lambda d: d["f1"])
    worst = ranked[:n]
    fig, ax = plt.subplots(figsize=(6.4, 4.6), dpi=140)
    ax.barh([d["breed"] for d in worst][::-1], [d["f1"] for d in worst][::-1], color=AMBER)
    ax.set(title=f"Lowest-scoring {len(worst)} classes (F1, test set)", xlabel="F1-score", xlim=(0, 1))
    ax.tick_params(axis="y", labelsize=7)
    fig.tight_layout()
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(path)
    plt.close(fig)


def plot_class_distribution(summary: dict, path: Path) -> None:
    fig, ax = plt.subplots(figsize=(6.4, 3.8), dpi=140)
    for name, color in (("train", NAVY), ("val", GREEN), ("test", AMBER)):
        counts = list(summary["splits"][name]["per_class_counts"].values())
        ax.hist(counts, bins=20, alpha=0.75, color=color, label=f"{name} (n={sum(counts)})")
    ax.set(title="Images per class", xlabel="Images in class", ylabel="Number of classes")
    ax.legend(frameon=False)
    fig.tight_layout()
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(path)
    plt.close(fig)
