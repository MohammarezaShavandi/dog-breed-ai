import io
import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

from src.preprocessing import PreprocessSpec, center_crop, load_rgb, preprocess_image, resize_shorter_side


class PreprocessTests(unittest.TestCase):
    def test_output_shape_dtype_range(self):
        spec = PreprocessSpec()
        img = Image.fromarray(np.random.default_rng(0).integers(0, 255, (300, 500, 3), dtype=np.uint8))
        a = preprocess_image(img, spec)
        self.assertEqual(a.shape, (3, 224, 224))
        self.assertEqual(a.dtype, np.float32)
        self.assertTrue(-3.0 < a.min() and a.max() < 3.0)

    def test_resize_shorter_side(self):
        spec = PreprocessSpec()
        r = resize_shorter_side(Image.new("RGB", (500, 300)), 256, "bilinear")
        self.assertEqual(r.size, (426, 256))
        r = resize_shorter_side(Image.new("RGB", (300, 500)), 256, "bilinear")
        self.assertEqual(r.size, (256, 426))
        self.assertEqual(center_crop(r, 224).size, (224, 224))

    def test_normalization_math(self):
        spec = PreprocessSpec(resize=8, crop=8, mean=(0.5, 0.5, 0.5), std=(0.25, 0.25, 0.25))
        white = preprocess_image(Image.new("RGB", (8, 8), (255, 255, 255)), spec)
        self.assertTrue(np.allclose(white, 2.0))
        black = preprocess_image(Image.new("RGB", (8, 8), (0, 0, 0)), spec)
        self.assertTrue(np.allclose(black, -2.0))

    def test_rgba_is_flattened_on_white(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "t.png"
            Image.new("RGBA", (10, 10), (0, 0, 0, 0)).save(p)       # fully transparent
            self.assertEqual(load_rgb(p).getpixel((0, 0)), (255, 255, 255))

    def test_exif_orientation_applied(self):
        im = Image.new("RGB", (40, 20), (10, 20, 30))
        exif = im.getexif(); exif[0x0112] = 6                         # rotate 90 on display
        buf = io.BytesIO(); im.save(buf, "JPEG", exif=exif); buf.seek(0)
        self.assertEqual(load_rgb(buf).size, (20, 40))

    def test_spec_roundtrip(self):
        with tempfile.TemporaryDirectory() as tmp:
            s = PreprocessSpec(resize=300, crop=288, interpolation="bicubic")
            s.save(Path(tmp) / "p.json")
            self.assertEqual(PreprocessSpec.load(Path(tmp) / "p.json"), s)


if __name__ == "__main__":
    unittest.main()
