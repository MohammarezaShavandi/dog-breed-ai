import unittest

import numpy as np

from src.metrics import compute_metrics, topk_accuracy


class MetricTests(unittest.TestCase):
    def setUp(self):
        # 3 classes, 6 samples, predictions crafted so the expected numbers are checkable by hand
        self.names = ["a", "b", "c"]
        self.y = np.array([0, 0, 1, 1, 2, 2])
        self.p = np.array([[.8, .1, .1],    # a  correct
                           [.2, .7, .1],    # a -> b wrong (a is 2nd)
                           [.1, .8, .1],    # b  correct
                           [.1, .2, .7],    # b -> c wrong (b is 2nd)
                           [.1, .1, .8],    # c  correct
                           [.3, .4, .3]])   # c -> b wrong (c ties for 2nd/3rd)

    def test_accuracy_and_confusion(self):
        m = compute_metrics(self.y, self.p, self.names)
        self.assertAlmostEqual(m["accuracy"], 3 / 6)
        self.assertEqual(m["confusion_matrix"], [[1, 1, 0], [0, 1, 1], [0, 1, 1]])
        self.assertEqual(m["num_samples"], 6)

    def test_precision_recall_f1(self):
        m = compute_metrics(self.y, self.p, self.names)
        pc = {d["breed"]: d for d in m["per_class"]}
        self.assertAlmostEqual(pc["a"]["precision"], 1.0)
        self.assertAlmostEqual(pc["a"]["recall"], 0.5)
        self.assertAlmostEqual(pc["b"]["precision"], 1 / 3)
        self.assertAlmostEqual(pc["b"]["recall"], 0.5)
        self.assertAlmostEqual(pc["c"]["precision"], 0.5)
        self.assertAlmostEqual(m["macro_recall"], 0.5)
        self.assertAlmostEqual(m["macro_precision"], (1 + 1 / 3 + 0.5) / 3)

    def test_topk(self):
        self.assertAlmostEqual(topk_accuracy(self.p, self.y, 1), 3 / 6)
        self.assertAlmostEqual(topk_accuracy(self.p, self.y, 2), 5 / 6)
        self.assertAlmostEqual(topk_accuracy(self.p, self.y, 3), 1.0)
        m = compute_metrics(self.y, self.p, self.names, topk=(1, 3))
        self.assertAlmostEqual(m["top3_accuracy"], 1.0)

    def test_class_with_no_predictions_is_zero_not_nan(self):
        y = np.array([0, 1]); p = np.array([[.9, .05, .05], [.9, .05, .05]])
        m = compute_metrics(y, p, self.names)
        self.assertEqual(next(d for d in m["per_class"] if d["breed"] == "c")["f1"], 0.0)

    def test_shape_mismatch_raises(self):
        with self.assertRaises(ValueError):
            compute_metrics(self.y, self.p[:, :2], self.names)

    def test_most_confused(self):
        m = compute_metrics(self.y, self.p, self.names)
        self.assertEqual(m["most_confused"][0]["count"], 1)


if __name__ == "__main__":
    unittest.main()
