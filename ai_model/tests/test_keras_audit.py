import unittest

import numpy as np

from keras_tools.evaluate_keras import leakage_audit, notebook_match


class AuditTests(unittest.TestCase):
    def test_counts_twins_and_accuracy_without_them(self):
        # test image t1 is byte-identical to train image a; t0, t2 are unique
        hashes = {"a": "h1", "b": "h2", "t0": "h3", "t1": "h1", "t2": "h4"}
        y = np.array([0, 1, 2])
        probs = np.array([[1, 0, 0], [0, 0, 1], [0, 0, 1]], dtype=float)   # t0 right, t1 wrong, t2 right
        a = leakage_audit(["a", "b"], ["t0", "t1", "t2"], hashes, probs, y)
        self.assertEqual(a["test_images_with_copy_in_train_or_val"], 1)
        self.assertEqual(a["test_images_excluding_duplicates"], 2)
        self.assertAlmostEqual(a["test_accuracy_all"], 2 / 3)
        self.assertAlmostEqual(a["test_accuracy_excluding_duplicates"], 1.0)
        self.assertEqual(a["redundant_files_in_dataset"], 1)

    def test_all_test_images_duplicated(self):
        a = leakage_audit(["a"], ["t"], {"a": "h", "t": "h"}, np.array([[1.0]]), np.array([0]))
        self.assertIsNone(a["test_accuracy_excluding_duplicates"])


class NotebookMatchTests(unittest.TestCase):
    REP = {"final_test_accuracy": 0.6391, "num_samples": 3087}

    def test_same_number_is_consistent_and_different_is_not(self):
        self.assertTrue(notebook_match(1973 / 3087, 3087, self.REP)["consistent"])      # 1973 correct = 0.6391 as printed
        self.assertFalse(notebook_match(0.70, 3087, self.REP)["consistent"])
        self.assertFalse(notebook_match(0.6391, 100, self.REP)["consistent"])            # different test-set size


if __name__ == "__main__":
    unittest.main()
