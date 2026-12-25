"""Image preprocessing shared by training-eval, evaluation, prediction and (as a mirrored copy) the backend.

Eval path:  EXIF-fix -> RGB (alpha on white) -> resize shorter side -> center crop -> /255 -> normalize -> CHW float32
Training adds torchvision augmentations on the PIL image and then uses the SAME `to_chw_array` normalization.
The spec is exported as preprocessing.json so the backend never guesses these values.
"""
from __future__ import annotations

import json
from dataclasses import asdict, dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

_INTERP = {"bilinear": Image.BILINEAR, "bicubic": Image.BICUBIC}


@dataclass(frozen=True)
class PreprocessSpec:
    resize: int = 256
    crop: int = 224
    interpolation: str = "bilinear"
    mean: tuple[float, float, float] = (0.485, 0.456, 0.406)
    std: tuple[float, float, float] = (0.229, 0.224, 0.225)

    def to_dict(self) -> dict:
        d = asdict(self)
        d["mean"], d["std"] = list(self.mean), list(self.std)
        return d

    @classmethod
    def from_dict(cls, d: dict) -> "PreprocessSpec":
        return cls(int(d["resize"]), int(d["crop"]), str(d["interpolation"]), tuple(d["mean"]), tuple(d["std"]))

    def save(self, path: Path) -> None:
        path.write_text(json.dumps(self.to_dict(), indent=2), encoding="utf-8")

    @classmethod
    def load(cls, path: Path) -> "PreprocessSpec":
        return cls.from_dict(json.loads(path.read_text(encoding="utf-8")))


def load_rgb(source) -> Image.Image:
    """Open a path/file-like as RGB, honoring EXIF orientation and flattening transparency onto white."""
    with Image.open(source) as im:
        im = ImageOps.exif_transpose(im)
        if im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info):
            im = im.convert("RGBA")
            bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
            im = Image.alpha_composite(bg, im)
        return im.convert("RGB")


def resize_shorter_side(img: Image.Image, size: int, interpolation: str) -> Image.Image:
    w, h = img.size
    if w <= h:
        new_w, new_h = size, max(1, int(size * h / w))
    else:
        new_w, new_h = max(1, int(size * w / h)), size
    return img if (new_w, new_h) == (w, h) else img.resize((new_w, new_h), _INTERP[interpolation])


def center_crop(img: Image.Image, size: int) -> Image.Image:
    w, h = img.size
    left, top = int(round((w - size) / 2.0)), int(round((h - size) / 2.0))
    return img.crop((left, top, left + size, top + size))


def to_chw_array(img: Image.Image, spec: PreprocessSpec) -> np.ndarray:
    arr = np.asarray(img, dtype=np.float32) / 255.0
    arr = (arr - np.asarray(spec.mean, dtype=np.float32)) / np.asarray(spec.std, dtype=np.float32)
    return np.ascontiguousarray(arr.transpose(2, 0, 1), dtype=np.float32)


def preprocess_image(img: Image.Image, spec: PreprocessSpec) -> np.ndarray:
    img = resize_shorter_side(img, spec.resize, spec.interpolation)
    img = center_crop(img, spec.crop)
    return to_chw_array(img, spec)
