import json
import tempfile
import unittest
from pathlib import Path

from src.report import build_report


def w(p: Path, obj):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(obj))


class ReportTests(unittest.TestCase):
    """Fixtures are synthetic and only exercise the aggregation logic (never shipped as results)."""

    def fixture(self, root: Path, with_test=True, limit=None):
        m = root / "metrics"
        w(m / "run_info.json", {"model": {"arch": "x", "num_parameters": 10}, "preprocessing": {"crop": 8},
                                "augmentation": {}, "training": {"limit_batches": limit}, "environment": {}})
        w(m / "history.json", {"train_loss": [1.0]})
        w(m / "splits_summary.json", {"num_classes": 2, "total_images": 4, "splits": {}})
        w(root / "labels.json", {"class_names": ["a", "b"]})
        if with_test:
            w(m / "test_metrics.json", {"accuracy": 0.5, "num_samples": 2, "confusion_matrix": [[1, 0], [1, 0]]})

    def test_untrained(self):
        with tempfile.TemporaryDirectory() as tmp:
            r = build_report(Path(tmp))
            self.assertEqual(r["status"], "untrained")
            self.assertIsNone(r["evaluation"])
            self.assertIn("test_metrics", r["missing"])

    def test_partial_then_complete(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.fixture(root, with_test=False)
            self.assertEqual(build_report(root)["status"], "partial")
            self.fixture(root, with_test=True)
            r = build_report(root)
            self.assertEqual(r["status"], "complete")
            self.assertEqual(r["evaluation"]["accuracy"], 0.5)
            self.assertIn("inference_benchmark", r["missing"])   # not measured -> reported as missing, not invented

    def test_limited_run_is_flagged(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.fixture(Path(tmp), limit=5)
            self.assertTrue(build_report(Path(tmp))["warnings"])


if __name__ == "__main__":
    unittest.main()


class OptionalSectionTests(unittest.TestCase):
    def test_notebook_reported_and_audit_are_passed_through_and_not_required(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            ReportTests().fixture(root)
            self.assertNotIn("notebook_reported", build_report(root)["missing"])
            w(root / "metrics" / "notebook_reported.json", {"final_test_accuracy": 0.5, "num_samples": 2})
            w(root / "metrics" / "leakage_audit.json", {"test_images": 2})
            rep = build_report(root)
            self.assertEqual(rep["reported_in_notebook"]["final_test_accuracy"], 0.5)
            self.assertEqual(rep["dataset_audit"]["test_images"], 2)


class MarkdownEdgeCaseTests(unittest.TestCase):
    def test_audit_with_no_unique_test_images_does_not_crash(self):
        from src.report import write_report
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            ReportTests().fixture(root)
            w(root / "metrics" / "leakage_audit.json", {
                "test_images": 4, "test_images_with_copy_in_train_or_val": 4, "test_accuracy_all": 0.5,
                "test_images_excluding_duplicates": 0, "test_accuracy_excluding_duplicates": None})
            write_report(root)                                   # used to raise TypeError
            self.assertIn("n/a", (root / "reports" / "model_report.md").read_text())
