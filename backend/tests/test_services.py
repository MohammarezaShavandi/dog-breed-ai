import io
import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from app.core.errors import AppError, ModelNotAvailable  # noqa: E402
from app.services.image_service import PreprocessSpec, decode_image, preprocess, resize_bilinear_tf  # noqa: E402
from app.services.model_service import ModelService, softmax  # noqa: E402
from tests.onnx_fixture import build_color_bundle  # noqa: E402


def encode(img: Image.Image, fmt: str, **kw) -> bytes:
    b = io.BytesIO()
    img.save(b, fmt, **kw)
    return b.getvalue()


class ImageServiceTests(unittest.TestCase):
    def test_accepts_jpg_png_webp(self):
        im = Image.new("RGB", (64, 48), (10, 200, 30))
        for fmt in ("JPEG", "PNG", "WEBP"):
            out = decode_image(encode(im, fmt), max_pixels=10**7)
            self.assertEqual(out.mode, "RGB")

    def test_rejections(self):
        im = Image.new("RGB", (64, 64))
        cases = [(b"", "empty_file", 400), (b"hello world", "unsupported_format", 415),
                 (encode(im, "GIF"), "unsupported_format", 415), (encode(im, "BMP"), "unsupported_format", 415),
                 (encode(Image.new("RGB", (16, 16)), "PNG"), "image_too_small", 422)]
        for data, code, status in cases:
            with self.assertRaises(AppError) as cm:
                decode_image(data, max_pixels=10**7)
            self.assertEqual((cm.exception.code, cm.exception.status_code), (code, status))
        with self.assertRaises(AppError) as cm:
            decode_image(encode(Image.new("RGB", (200, 200)), "PNG"), max_pixels=1000)
        self.assertEqual(cm.exception.code, "image_dimensions_too_large")

    def test_truncated_file_is_corrupt(self):
        rng = np.random.default_rng(0)
        data = encode(Image.fromarray(rng.integers(0, 255, (128, 128, 3), dtype=np.uint8)), "PNG")
        with self.assertRaises(AppError) as cm:
            decode_image(data[: len(data) // 2], max_pixels=10**7)
        self.assertEqual(cm.exception.code, "corrupt_image")
        self.assertEqual(cm.exception.status_code, 400)

    def test_parity_with_training_preprocessing(self):
        """Backend preprocessing must equal ai_model/src/preprocessing.py bit-for-bit on the same pixels."""
        sys.path.insert(0, str(ROOT.parent / "ai_model"))
        from src.preprocessing import PreprocessSpec as TrainSpec, load_rgb, preprocess_image
        rng = np.random.default_rng(1)
        for interp in ("bilinear", "bicubic"):
            ts = TrainSpec(resize=256, crop=224, interpolation=interp)
            bs = PreprocessSpec.from_dict({'resize': 256, 'crop': 224, 'interpolation': interp, 'mean': list(ts.mean), 'std': list(ts.std)})
            for (w, h, mode) in [(500, 333, "RGB"), (301, 640, "RGB"), (224, 224, "RGB"), (800, 256, "L"), (400, 300, "RGBA"), (260, 310, "P")]:
                arr = rng.integers(0, 255, (h, w, 3), dtype=np.uint8)
                im = Image.fromarray(arr)
                im = im.convert("RGBA") if mode == "RGBA" else im.convert("L") if mode == "L" else im.convert("P") if mode == "P" else im
                data = encode(im, "PNG")
                expected = preprocess_image(load_rgb(io.BytesIO(data)), ts)
                got = preprocess(decode_image(data, max_pixels=10**8), bs)
                self.assertEqual(got.shape, (1, 3, 224, 224))
                self.assertTrue(np.array_equal(got[0], expected), f"mismatch for {w}x{h} {mode} {interp}")


class ModelServiceTests(unittest.TestCase):
    """Run against a synthetic colour-classifier ONNX (see onnx_fixture.py) to test plumbing with real ONNX Runtime."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.bundle = build_color_bundle(Path(self.tmp.name))
        self.svc = ModelService(self.bundle, top_k=3)
        self.svc.load()

    def tearDown(self):
        self.tmp.cleanup()

    def run_color(self, rgb):
        img = decode_image(encode(Image.new("RGB", (80, 60), rgb), "PNG"), max_pixels=10**7)
        return self.svc.predict(preprocess(img, self.svc.spec))

    def test_labels_and_topk_and_probabilities(self):
        for rgb, name in (((255, 0, 0), "Red"), ((0, 255, 0), "Green"), ((0, 0, 255), "Blue")):
            preds = self.run_color(rgb)
            self.assertEqual(preds[0].breed, name)
            self.assertEqual(len(preds), 3)
            self.assertAlmostEqual(sum(p.confidence for p in preds), 1.0, places=6)
            self.assertTrue(all(preds[i].confidence >= preds[i + 1].confidence for i in range(2)))
            self.assertGreater(preds[0].confidence, 0.99)

    def test_load_is_idempotent_and_ready(self):
        self.assertTrue(self.svc.ready)
        self.assertEqual(self.svc.class_names, ["Red", "Green", "Blue"])

    def test_missing_bundle_reports_files(self):
        with tempfile.TemporaryDirectory() as empty:
            with self.assertRaises(ModelNotAvailable) as cm:
                ModelService(Path(empty)).load()
            self.assertIn("model.onnx", str(cm.exception))

    def test_label_count_mismatch_is_rejected(self):
        (self.bundle / "labels.json").write_text('{"class_names": ["only", "two"]}')
        with self.assertRaises(ModelNotAvailable):
            ModelService(self.bundle).load()

    def test_predict_before_load_is_503(self):
        with self.assertRaises(AppError) as cm:
            ModelService(self.bundle).predict(np.zeros((1, 3, 32, 32), dtype=np.float32))
        self.assertEqual(cm.exception.status_code, 503)

    def test_wrong_input_shape_is_500_inference_failed(self):
        with self.assertRaises(AppError) as cm:
            self.svc.predict(np.zeros((1, 1, 5, 5), dtype=np.float32))
        self.assertEqual(cm.exception.code, "inference_failed")

    def test_softmax_stable(self):
        p = softmax(np.array([[1000.0, 1000.0, -1000.0]]))
        self.assertTrue(np.allclose(p, [[0.5, 0.5, 0.0]]))


class TfResizeTests(unittest.TestCase):
    """resize_bilinear_tf must follow tf.image.resize(bilinear): half-pixel centres, edge clamp, no antialiasing."""

    @staticmethod
    def img(arr2d):
        a = np.asarray(arr2d, dtype=np.uint8)
        return Image.fromarray(np.stack([a, a, a], axis=-1))

    def test_hand_derived_2x2_to_4x4(self):
        out = resize_bilinear_tf(self.img([[0, 100], [200, 40]]), 4)[..., 0]
        # per axis the taps are [p0, .75 p0 + .25 p1, .25 p0 + .75 p1, p1]
        row = lambda a, b: np.array([a, .75 * a + .25 * b, .25 * a + .75 * b, b])  # noqa: E731
        top, bottom = row(0, 100), row(200, 40)
        expected = np.stack([top, .75 * top + .25 * bottom, .25 * top + .75 * bottom, bottom])
        self.assertTrue(np.allclose(out, expected, atol=1e-4), out)

    def test_identity_and_constant(self):
        rng = np.random.default_rng(0)
        a = rng.integers(0, 255, (40, 40, 3), dtype=np.uint8)
        self.assertTrue(np.allclose(resize_bilinear_tf(Image.fromarray(a), 40), a, atol=1e-4))
        flat = resize_bilinear_tf(Image.new("RGB", (300, 170), (12, 99, 201)), 96)
        self.assertTrue(np.allclose(flat, [12, 99, 201], atol=1e-3))

    def test_upscale_interior_matches_pil_bilinear(self):
        rng = np.random.default_rng(1)
        a = rng.integers(0, 255, (24, 24, 3), dtype=np.uint8)
        ours = resize_bilinear_tf(Image.fromarray(a), 96)
        pil = np.asarray(Image.fromarray(a).resize((96, 96), Image.BILINEAR), dtype=np.float32)
        self.assertLessEqual(np.abs(ours[4:-4, 4:-4] - pil[4:-4, 4:-4]).max(), 1.0)

    def test_downscale_is_not_antialiased(self):
        """63 -> 21 samples exactly the pixel centres 1, 4, 7, ... of a 1-pixel checkerboard, so extremes survive;
        an antialiased resize (PIL) would average them to ~127."""
        a = (np.indices((63, 63)).sum(axis=0) % 2 * 255).astype(np.uint8)
        out = resize_bilinear_tf(self.img(a), 21)[..., 0]
        self.assertEqual((out.min(), out.max()), (0.0, 255.0))
        pil = np.asarray(Image.fromarray(a).resize((21, 21), Image.BILINEAR), dtype=np.float32)
        self.assertLess(pil.max() - pil.min(), 200)   # confirms the two methods really differ here

    def test_output_shape_dtype_range_and_large_input(self):
        out = resize_bilinear_tf(Image.new("RGB", (3000, 2000), (255, 0, 0)), 96)
        self.assertEqual((out.shape, out.dtype), ((96, 96, 3), np.float32))
        self.assertTrue(0 <= out.min() and out.max() <= 255)


class KerasContractTests(unittest.TestCase):
    """Bundle shaped like the Keras model: NHWC raw 0-255 input, squash resize, softmax already in the graph."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.bundle = build_color_bundle(Path(self.tmp.name), keras_style=True)
        self.svc = ModelService(self.bundle, top_k=3)
        self.svc.load()

    def tearDown(self):
        self.tmp.cleanup()

    def test_spec_and_preprocess_shape(self):
        self.assertEqual(self.svc.spec.mode, "squash")
        img = decode_image(encode(Image.new("RGB", (200, 120), (255, 0, 0)), "PNG"), max_pixels=10**7)
        x = preprocess(img, self.svc.spec)
        self.assertEqual(x.shape, (1, 32, 32, 3))
        self.assertTrue(np.allclose(x[..., 0], 255.0) and np.allclose(x[..., 1:], 0.0))   # raw values, no mean/std

    def test_predictions_and_no_double_softmax(self):
        import onnxruntime as ort
        img = decode_image(encode(Image.new("RGB", (90, 70), (0, 255, 0)), "PNG"), max_pixels=10**7)
        x = preprocess(img, self.svc.spec)
        sess = ort.InferenceSession(str(self.bundle / "model.onnx"), providers=["CPUExecutionProvider"])
        raw = sess.run(None, {sess.get_inputs()[0].name: x})[0][0]
        preds = self.svc.predict(x)
        self.assertEqual(preds[0].breed, "Green")
        self.assertAlmostEqual(preds[0].confidence, float(raw.max()), places=6)   # equals the model output itself
        self.assertAlmostEqual(sum(p.confidence for p in preds), 1.0, places=6)

    def test_layout_mismatch_is_rejected(self):
        import json
        spec = json.loads((self.bundle / "preprocessing.json").read_text())
        spec["layout"] = "NCHW"                                                    # lies about the model's layout
        (self.bundle / "preprocessing.json").write_text(json.dumps(spec))
        with self.assertRaises(ModelNotAvailable):
            ModelService(self.bundle).load()

    def test_invalid_specs_are_rejected(self):
        for bad in ({"mode": "squash", "size": 8, "interpolation": "bilinear_tf", "layout": "XYZ"},
                    {"mode": "center_crop", "size": 8, "resize": 9, "interpolation": "bilinear_tf"}):
            with self.assertRaises(ValueError):
                PreprocessSpec.from_dict(bad)


if __name__ == "__main__":
    unittest.main()
