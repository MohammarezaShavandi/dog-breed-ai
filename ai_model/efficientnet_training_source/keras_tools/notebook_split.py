"""Re-create, call for call, the train/val/test split used by the notebook (TensorFlow-free).

Notebook cells 5-7: classes = sorted(dirs); files in os.listdir order (NTFS lists names sorted, so we sort explicitly: the same
order on Windows, Linux and Docker bind mounts), extensions .jpg/.jpeg/.png;
train_test_split(test_size=0.30, stratify, random_state=42) then (test_size=0.50, stratify, random_state=42).
"""
from __future__ import annotations

import os
from dataclasses import dataclass

import numpy as np
from sklearn.model_selection import train_test_split

VALID_EXT = (".jpg", ".jpeg", ".png")


@dataclass
class NotebookSplit:
    classes: list[str]
    train_paths: np.ndarray
    val_paths: np.ndarray
    test_paths: np.ndarray
    train_labels: np.ndarray
    val_labels: np.ndarray
    test_labels: np.ndarray


def split_arrays(image_paths: np.ndarray, labels: np.ndarray, seed: int = 42):
    tr_p, tmp_p, tr_l, tmp_l = train_test_split(image_paths, labels, test_size=0.30, stratify=labels, random_state=seed)
    va_p, te_p, va_l, te_l = train_test_split(tmp_p, tmp_l, test_size=0.50, stratify=tmp_l, random_state=seed)
    return tr_p, va_p, te_p, tr_l, va_l, te_l


def recreate_notebook_split(data_dir: str, seed: int = 42) -> NotebookSplit:
    classes = sorted([f for f in os.listdir(data_dir) if os.path.isdir(os.path.join(data_dir, f))])
    paths, labels = [], []
    for label, cls in enumerate(classes):
        cdir = os.path.join(data_dir, cls)
        for fname in sorted(os.listdir(cdir)):              # NTFS order == sorted order for these file names
            if fname.lower().endswith(VALID_EXT):
                paths.append(os.path.join(cdir, fname))
                labels.append(label)
    tr_p, va_p, te_p, tr_l, va_l, te_l = split_arrays(np.array(paths), np.array(labels, dtype=np.int32), seed)
    return NotebookSplit(classes, tr_p, va_p, te_p, tr_l, va_l, te_l)
