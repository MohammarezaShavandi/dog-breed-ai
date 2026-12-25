import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

from breed_data.pick_breed_images import cover_crop, pick_for_breed, score_image

ROOT = Path(__file__).resolve().parents[1]


def photo(seed, size=(500, 375), blur=False):
    rng = np.random.default_rng(seed)
    base = rng.integers(60, 200, (size[1] // 8, size[0] // 8, 3), dtype=np.uint8)
    im = Image.fromarray(base).resize(size, Image.NEAREST)
    return im.filter(ImageFilter.GaussianBlur(6)) if blur else im


class PickImageTests(unittest.TestCase):
    """Synthetic images only exercise the selection and file-writing code."""

    def test_sharper_larger_landscape_photo_wins(self):
        with tempfile.TemporaryDirectory() as tmp:
            d = Path(tmp)
            photo(1, blur=True).save(d / "blurry.jpg")
            photo(2).save(d / "sharp.jpg")
            photo(3, size=(120, 90)).save(d / "tiny.jpg")
            photo(4, size=(300, 500)).save(d / "portrait.jpg")
            self.assertEqual(pick_for_breed(d)[0].name, "sharp.jpg")

    def test_cover_crop_output_size(self):
        self.assertEqual(cover_crop(photo(5, (800, 300)), 640, 480).size, (640, 480))
        self.assertEqual(cover_crop(photo(6, (300, 900)), 640, 480).size, (640, 480))

    def test_score_is_finite_for_flat_image(self):
        self.assertTrue(np.isfinite(score_image(Image.new("RGB", (400, 300), (128, 128, 128)))))

    def test_end_to_end_cli(self):
        with tempfile.TemporaryDirectory() as tmp:
            t = Path(tmp)
            breeds = [{"name": "Pug", "slug": "pug", "classDir": "n1-Pug"}, {"name": "Samoyed", "slug": "samoyed", "classDir": "n2-Samoyed"}]
            for b in breeds:
                (t / "data" / b["classDir"]).mkdir(parents=True)
                for i in range(5):
                    photo(10 + i).save(t / "data" / b["classDir"] / f"{i}.jpg")
            (t / "breeds.json").write_text(json.dumps(breeds))
            r = subprocess.run([sys.executable, "-m", "breed_data.pick_breed_images", "--data", str(t / "data"), "--breeds", str(t / "breeds.json"),
                                "--out", str(t / "out"), "--hero-out", str(t / "hero"), "--sheet", str(t / "sheet.jpg"), "--hero", "pug,samoyed,unknown"],
                               cwd=ROOT, capture_output=True, text=True)
            self.assertEqual(r.returncode, 0, r.stderr)
            self.assertEqual(Image.open(t / "out" / "pug.jpg").size, (640, 480))
            self.assertIn("pug", json.loads((t / "out" / "manifest.json").read_text()))
            self.assertTrue((t / "sheet.jpg").exists() and (t / "hero" / "hero-dog.jpg").exists() and (t / "hero" / "dog-2.jpg").exists())
            bad = subprocess.run([sys.executable, "-m", "breed_data.pick_breed_images", "--data", str(t / "nope"), "--breeds", str(t / "breeds.json"),
                                  "--out", str(t / "o2"), "--sheet", str(t / "s2.jpg")], cwd=ROOT, capture_output=True, text=True)
            self.assertNotEqual(bad.returncode, 0)


if __name__ == "__main__":
    unittest.main()
