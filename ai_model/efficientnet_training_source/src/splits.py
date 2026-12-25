"""Dataset discovery, leakage-safe train/val/test splitting (no torch).

Stanford Dogs layout expected under `data.root`:
    Images/n02085620-Chihuahua/n02085620_10074.jpg ...
    train_list.mat, test_list.mat           (optionally inside a lists/ folder)
If the official lists are absent we fall back to a stratified split of a directory scan.
"""
from __future__ import annotations

import hashlib
import json
import re
import warnings
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from scipy.io import loadmat
from sklearn.model_selection import train_test_split

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
Sample = tuple[str, int]  # (posix path relative to Images/, class index)


class LeakageError(RuntimeError):
    pass


def pretty_name(dirname: str) -> str:
    """'n02085620-Chihuahua' -> 'Chihuahua', 'n02097209-standard_schnauzer' -> 'Standard schnauzer'."""
    name = dirname.split("-", 1)[1] if re.match(r"^n\d{8}-", dirname) else dirname
    name = name.replace("_", " ")
    return name[:1].upper() + name[1:]


def discover_classes(images_dir: Path) -> tuple[list[str], list[str]]:
    class_dirs = sorted(p.name for p in images_dir.iterdir() if p.is_dir())
    if not class_dirs:
        raise FileNotFoundError(f"No class folders found in {images_dir}")
    return class_dirs, [pretty_name(d) for d in class_dirs]


def scan_images(images_dir: Path, class_dirs: list[str]) -> list[Sample]:
    idx = {d: i for i, d in enumerate(class_dirs)}
    out: list[Sample] = []
    for d in class_dirs:
        for f in sorted((images_dir / d).iterdir()):
            if f.suffix.lower() in IMAGE_EXTS:
                out.append((f"{d}/{f.name}", idx[d]))
    return out


def _unwrap(x) -> str:
    while isinstance(x, np.ndarray):
        x = x.ravel()[0]
    return str(x)


def _find_list(root: Path, name: str) -> Path | None:
    for cand in (root / name, root / "lists" / name):
        if cand.exists():
            return cand
    return None


def load_official_list(mat_path: Path, class_dirs: list[str]) -> list[Sample]:
    m = loadmat(str(mat_path))
    files = [_unwrap(x).replace("\\", "/") for x in m["file_list"].ravel()]
    idx = {d: i for i, d in enumerate(class_dirs)}
    samples = [(f, idx[f.split("/")[0]]) for f in files]  # label from folder name = ground truth
    if "labels" in m:
        mat_labels = m["labels"].ravel().astype(int) - 1
        if not np.array_equal(mat_labels, np.array([s[1] for s in samples])):
            warnings.warn(f"{mat_path.name}: 'labels' disagree with folder names; folder names are used.")
    return samples


def stratified_split(samples: list[Sample], fraction: float, seed: int) -> tuple[list[Sample], list[Sample]]:
    labels = [s[1] for s in samples]
    keep_idx, hold_idx = train_test_split(
        np.arange(len(samples)), test_size=fraction, stratify=labels, random_state=seed
    )
    return [samples[i] for i in sorted(keep_idx)], [samples[i] for i in sorted(hold_idx)]


@dataclass
class Splits:
    train: list[Sample]
    val: list[Sample]
    test: list[Sample]
    class_dirs: list[str]
    class_names: list[str]
    source: str
    removed_duplicates: int = 0

    def summary(self) -> dict:
        n = len(self.class_names)
        out: dict = {"num_classes": n, "source": self.source, "removed_exact_duplicates": self.removed_duplicates,
                     "splits": {}}
        for name in ("train", "val", "test"):
            counts = np.bincount([s[1] for s in getattr(self, name)], minlength=n)
            out["splits"][name] = {
                "num_images": int(counts.sum()),
                "per_class_min": int(counts.min()), "per_class_max": int(counts.max()),
                "per_class_mean": round(float(counts.mean()), 2), "per_class_std": round(float(counts.std()), 2),
                "per_class_counts": {self.class_names[i]: int(c) for i, c in enumerate(counts)},
            }
        out["total_images"] = sum(v["num_images"] for v in out["splits"].values())
        return out


def file_md5s(images_dir: Path, rels: list[str]) -> dict[str, str]:
    return {r: _md5(images_dir / r) for r in rels}


def drop_duplicates(samples: list[Sample], hashes: dict[str, str], blocked: set[str] | None = None) -> tuple[list[Sample], int]:
    """Keep the first file of each identical-content group; also drop anything whose hash is in `blocked`."""
    seen, out, removed = set(blocked or ()), [], 0
    for s in samples:
        h = hashes[s[0]]
        if h in seen:
            removed += 1
            continue
        seen.add(h)
        out.append(s)
    return out, removed


def build_splits(root: Path, val_fraction: float, seed: int, fallback_test_fraction: float = 0.15,
                 dedupe: bool = False) -> Splits:
    images_dir = root / "Images"
    if not images_dir.is_dir():
        raise FileNotFoundError(f"{images_dir} not found. See ai_model/README.md for dataset download steps.")
    class_dirs, class_names = discover_classes(images_dir)
    train_list, test_list = _find_list(root, "train_list.mat"), _find_list(root, "test_list.mat")
    if train_list and test_list:
        train_all, test = load_official_list(train_list, class_dirs), load_official_list(test_list, class_dirs)
        removed = 0
        if dedupe:  # the official test list stays authoritative: duplicates are removed from train, never from test
            hashes = file_md5s(images_dir, [x[0] for x in train_all + test])
            test, r1 = drop_duplicates(test, hashes)
            train_all, r2 = drop_duplicates(train_all, hashes, blocked={hashes[x[0]] for x in test})
            removed = r1 + r2
        train, val = stratified_split(train_all, val_fraction, seed)
        source = "official train/test lists; validation carved from official train (stratified)"
    else:
        warnings.warn("Official list files not found; using a stratified split of a directory scan.")
        everything = scan_images(images_dir, class_dirs)
        removed = 0
        if dedupe:
            everything, removed = drop_duplicates(everything, file_md5s(images_dir, [x[0] for x in everything]))
        rest, test = stratified_split(everything, fallback_test_fraction, seed)
        train, val = stratified_split(rest, val_fraction / (1 - fallback_test_fraction), seed)
        source = "directory scan; stratified train/val/test"
    splits = Splits(train, val, test, class_dirs, class_names, source, removed)
    assert_no_leakage(splits)
    return splits


def assert_no_leakage(splits: Splits) -> None:
    """Splits must be pairwise disjoint by path and by file name."""
    names = ("train", "val", "test")
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            pa, pb = {s[0] for s in getattr(splits, a)}, {s[0] for s in getattr(splits, b)}
            if pa & pb:
                raise LeakageError(f"{len(pa & pb)} images appear in both '{a}' and '{b}'")
            fa, fb = {p.rsplit("/", 1)[-1] for p in pa}, {p.rsplit("/", 1)[-1] for p in pb}
            if fa & fb:
                raise LeakageError(f"{len(fa & fb)} file names appear in both '{a}' and '{b}'")


def _md5(path: Path) -> str:
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def assert_no_content_duplicates(splits: Splits, images_dir: Path) -> int:
    """Byte-identical files must not cross splits. Returns the number of hashed files.
    (Catches exact duplicates only, not re-encoded or cropped near-duplicates.)"""
    seen: dict[str, str] = {}
    n = 0
    for name in ("train", "val", "test"):
        for rel, _ in getattr(splits, name):
            digest = _md5(images_dir / rel)
            n += 1
            if digest in seen and seen[digest] != name:
                raise LeakageError(f"Identical image content in '{seen[digest]}' and '{name}': {rel}")
            seen.setdefault(digest, name)
    return n


def save_splits(splits: Splits, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    payload = {"source": splits.source, "class_dirs": splits.class_dirs, "class_names": splits.class_names,
               "removed_duplicates": splits.removed_duplicates, "train": splits.train, "val": splits.val, "test": splits.test}
    path.write_text(json.dumps(payload), encoding="utf-8")


def load_splits(path: Path) -> Splits:
    d = json.loads(path.read_text(encoding="utf-8"))
    conv = lambda xs: [(a, int(b)) for a, b in xs]  # noqa: E731
    return Splits(conv(d["train"]), conv(d["val"]), conv(d["test"]), d["class_dirs"], d["class_names"], d["source"],
                  d.get("removed_duplicates", 0))


def save_labels(splits: Splits, path: Path) -> None:
    """labels.json is the single source of truth for class index -> breed name (training, eval, API)."""
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"num_classes": len(splits.class_names), "class_names": splits.class_names,
                                "class_dirs": splits.class_dirs}, indent=2), encoding="utf-8")
