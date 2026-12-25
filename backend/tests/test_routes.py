"""HTTP-level tests. Requires fastapi + httpx (pip install -r requirements.txt httpx). Skipped if absent."""
import io
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

try:
    from fastapi.testclient import TestClient
except Exception:  # noqa: BLE001
    TestClient = None

from tests.onnx_fixture import build_color_bundle  # noqa: E402


@unittest.skipIf(TestClient is None, "fastapi/httpx not installed")
class RouteTests(unittest.TestCase):
    def setUp(self):
        import tempfile
        from PIL import Image
        from app.core.config import Settings
        from app.main import create_app
        self.tmp = tempfile.TemporaryDirectory()
        bundle = build_color_bundle(Path(self.tmp.name))
        self.client_cm = TestClient(create_app(Settings(bundle_dir=bundle, cors_origins="http://localhost:5173")))
        self.client = self.client_cm.__enter__()
        self.Image = Image

    def tearDown(self):
        self.client_cm.__exit__(None, None, None)
        self.tmp.cleanup()

    def png(self, color, size=(80, 60)):
        b = io.BytesIO()
        self.Image.new("RGB", size, color).save(b, "PNG")
        return b.getvalue()

    def test_health_ok(self):
        r = self.client.get("/api/health")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.json()["model_loaded"])

    def test_predict_ok(self):
        r = self.client.post("/api/predict", files={"file": ("a.png", self.png((255, 0, 0)), "image/png")})
        self.assertEqual(r.status_code, 200, r.text)
        body = r.json()
        self.assertEqual(body["predicted_breed"], "Red")
        self.assertAlmostEqual(sum(p["confidence"] for p in body["top_predictions"]), 1.0, places=5)

    def test_error_statuses(self):
        post = lambda data, name="x.bin": self.client.post("/api/predict", files={"file": (name, data)})  # noqa: E731
        self.assertEqual(post(b"not an image").status_code, 415)
        self.assertEqual(post(b"").status_code, 400)
        gif = io.BytesIO(); self.Image.new("RGB", (64, 64)).save(gif, "GIF")
        self.assertEqual(post(gif.getvalue()).status_code, 415)
        self.assertEqual(self.client.post("/api/predict").status_code, 422)
        r = post(b"not an image")
        self.assertFalse(r.json()["success"])
        self.assertEqual(r.json()["error"]["code"], "unsupported_format")

    def test_breeds_and_missing_report(self):
        self.assertEqual(self.client.get("/api/breeds").json()["num_classes"], 3)
        self.assertEqual(self.client.get("/api/model/report").status_code, 404)

    def test_cors_blocks_unknown_origin(self):
        r = self.client.get("/api/health", headers={"Origin": "https://evil.example"})
        self.assertNotIn("access-control-allow-origin", r.headers)
        r = self.client.get("/api/health", headers={"Origin": "http://localhost:5173"})
        self.assertEqual(r.headers.get("access-control-allow-origin"), "http://localhost:5173")


if __name__ == "__main__":
    unittest.main()
