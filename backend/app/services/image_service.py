"""Upload validation, decoding and preprocessing. Framework-free (raises AppError).

The numbers and the pipeline kind come from preprocessing.json exported next to the model, never guessed:
  mode "center_crop": resize shorter side, centre crop, mean/std normalise, NCHW   (PyTorch pipeline, legacy files)
  mode "squash":      resize the WHOLE image to size x size (aspect ratio not kept), raw 0-255 values, NHWC
                      (the Keras notebook model; its rescaling x/127.5-1 lives inside the model graph)
Interpolation "bilinear_tf" reproduces tf.image.resize(method="bilinear") exactly: half-pixel centres and no
antialiasing, which differs from PIL's antialiased downscaling.
"""
from __future__ import annotations

import io
import json
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

from app.core.errors import AppError

ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}
_PIL_INTERP = {"bilinear": Image.BILINEAR, "bicubic": Image.BICUBIC}
MIN_SIDE = 32


@dataclass(frozen=True)
class PreprocessSpec:
    mode: str                                   # "center_crop" | "squash"
    size: int                                   # final side length in pixels
    resize: int                                 # shorter-side target (center_crop only)
    interpolation: str                          # "bilinear" | "bicubic" | "bilinear_tf"
    mean: tuple[float, ...] | None = None
    std: tuple[float, ...] | None = None
    layout: str = "NCHW"                        # "NCHW" | "NHWC"
    model_output: str = "logits"                # "logits" | "probabilities"

    @property
    def crop(self) -> int:                      # backwards-compatible alias
        return self.size

    @property
    def input_shape(self) -> tuple[int, int, int, int]:
        return (1, 3, self.size, self.size) if self.layout == "NCHW" else (1, self.size, self.size, 3)

    @classmethod
    def from_dict(cls, d: dict) -> "PreprocessSpec":
        if "mode" not in d:  # legacy file written by the PyTorch pipeline
            return cls("center_crop", int(d["crop"]), int(d["resize"]), str(d["interpolation"]),
                       tuple(d["mean"]), tuple(d["std"]))
        spec = cls(str(d["mode"]), int(d["size"]), int(d.get("resize", d["size"])), str(d["interpolation"]),
                   tuple(d["mean"]) if d.get("mean") else None, tuple(d["std"]) if d.get("std") else None,
                   str(d.get("layout", "NCHW")), str(d.get("model_output", "logits")))
        if spec.mode not in ("center_crop", "squash") or spec.layout not in ("NCHW", "NHWC") \
                or spec.model_output not in ("logits", "probabilities") \
                or spec.interpolation not in ("bilinear", "bicubic", "bilinear_tf") \
                or (spec.interpolation == "bilinear_tf" and spec.mode != "squash"):
            raise ValueError(f"Unsupported preprocessing spec: {d}")
        return spec

    @classmethod
    def load(cls, path: Path) -> "PreprocessSpec":
        return cls.from_dict(json.loads(path.read_text(encoding="utf-8")))


def decode_image(data: bytes, *, max_pixels: int) -> Image.Image:
    """Validate and decode upload bytes into an RGB PIL image."""
    if not data:
        raise AppError("empty_file", "The uploaded file is empty.", 400)
    try:
        with Image.open(io.BytesIO(data)) as probe:
            fmt, (w, h) = probe.format, probe.size
    except UnidentifiedImageError:
        raise AppError("unsupported_format", "This file is not a supported image. Upload a JPG, PNG or WEBP.", 415)
    except Image.DecompressionBombError:
        raise AppError("image_dimensions_too_large", "The image dimensions are too large.", 422)
    except (OSError, ValueError, SyntaxError):
        raise AppError("corrupt_image", "The image file is corrupted and cannot be read.", 400)

    if fmt not in ALLOWED_FORMATS:
        raise AppError("unsupported_format", f"{fmt or 'This'} images are not supported. Upload a JPG, PNG or WEBP.", 415)
    if w * h > max_pixels:
        raise AppError("image_dimensions_too_large", f"The image is too large ({w}x{h}). Use a smaller photo.", 422)
    if min(w, h) < MIN_SIDE:
        raise AppError("image_too_small", f"The image is too small ({w}x{h}). Minimum side is {MIN_SIDE}px.", 422)

    try:
        with Image.open(io.BytesIO(data)) as im:
            im = ImageOps.exif_transpose(im)
            if im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info):
                im = im.convert("RGBA")
                im = Image.alpha_composite(Image.new("RGBA", im.size, (255, 255, 255, 255)), im)
            return im.convert("RGB")
    except (OSError, ValueError, SyntaxError):
        raise AppError("corrupt_image", "The image file is corrupted and cannot be read.", 400)


def _axis_weights(n_in: int, n_out: int):
    """Half-pixel-centre linear interpolation taps along one axis (TensorFlow resize_bilinear semantics)."""
    scale = np.float32(n_in) / np.float32(n_out)
    src = (np.arange(n_out, dtype=np.float32) + np.float32(0.5)) * scale - np.float32(0.5)
    src = np.clip(src, 0.0, n_in - 1)
    lo = np.floor(src).astype(np.int64)
    hi = np.minimum(lo + 1, n_in - 1)
    return lo, hi, (src - lo).astype(np.float32)


def resize_bilinear_tf(img: Image.Image, size: int) -> np.ndarray:
    """RGB image -> float32 (size, size, 3) with values 0-255, like tf.image.resize(img, (size, size)).
    Gathers only the 4 taps per output pixel, so memory stays small even for large photos."""
    a = np.asarray(img)  # uint8, H x W x 3
    y0, y1, fy = _axis_weights(a.shape[0], size)
    x0, x1, fx = _axis_weights(a.shape[1], size)
    tl, tr, bl, br = (a[np.ix_(yy, xx)].astype(np.float32) for yy, xx in ((y0, x0), (y0, x1), (y1, x0), (y1, x1)))
    fx, fy = fx[None, :, None], fy[:, None, None]
    top = tl + (tr - tl) * fx
    bottom = bl + (br - bl) * fx
    return (top + (bottom - top) * fy).astype(np.float32)


def preprocess(img: Image.Image, spec: PreprocessSpec) -> np.ndarray:
    """RGB PIL image -> float32 batch of one in the layout the model expects."""
    if spec.mode == "squash":
        if spec.interpolation == "bilinear_tf":
            arr = resize_bilinear_tf(img, spec.size)
        else:
            arr = np.asarray(img.resize((spec.size, spec.size), _PIL_INTERP[spec.interpolation]), dtype=np.float32)
    else:
        w, h = img.size
        if w <= h:
            nw, nh = spec.resize, max(1, int(spec.resize * h / w))
        else:
            nw, nh = max(1, int(spec.resize * w / h)), spec.resize
        if (nw, nh) != (w, h):
            img = img.resize((nw, nh), _PIL_INTERP[spec.interpolation])
        w, h = img.size
        left, top = int(round((w - spec.size) / 2.0)), int(round((h - spec.size) / 2.0))
        arr = np.asarray(img.crop((left, top, left + spec.size, top + spec.size)), dtype=np.float32)
        arr = arr / 255.0
    if spec.mean is not None and spec.std is not None:
        if spec.mode == "squash":
            arr = arr / 255.0
        arr = (arr - np.asarray(spec.mean, dtype=np.float32)) / np.asarray(spec.std, dtype=np.float32)
    if spec.layout == "NCHW":
        arr = arr.transpose(2, 0, 1)
    return np.ascontiguousarray(arr[None], dtype=np.float32)
