import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

from keras_tools.notebook_split import recreate_notebook_split, split_arrays


class NotebookSplitTests(unittest.TestCase):
    def test_sizes_match_the_notebook_for_20580_images(self):
        rng = np.random.default_rng(0)
        counts = rng.integers(148, 253, 120)
        counts = (counts * 20580 // counts.sum()).astype(int)
        counts[0] += 20580 - counts.sum()                       # exactly 20,580 images over 120 classes
        labels = np.repeat(np.arange(120), counts).astype(np.int32)
        paths = np.array([f"img{i}.jpg" for i in range(len(labels))])
        tr, va, te, *_ = split_arrays(paths, labels)
        self.assertEqual((len(tr), len(va), len(te)), (14406, 3087, 3087))     # numbers printed by the notebook

    def test_disjoint_stratified_and_deterministic(self):
        with tempfile.TemporaryDirectory() as tmp:
            for c in ("b_class", "a_class"):
                (Path(tmp) / c).mkdir()
                for i in range(40):
                    Image.new("RGB", (8, 8), (i, i, i)).save(Path(tmp) / c / f"{i}.jpg")
            a, b = recreate_notebook_split(tmp), recreate_notebook_split(tmp)
            self.assertEqual(a.classes, ["a_class", "b_class"])
            self.assertEqual(list(a.test_paths), list(b.test_paths))
            sets = [set(a.train_paths), set(a.val_paths), set(a.test_paths)]
            self.assertFalse(sets[0] & sets[1] or sets[0] & sets[2] or sets[1] & sets[2])
            self.assertEqual(sorted(np.bincount(a.test_labels)), [6, 6])


class OrderIndependenceTest(unittest.TestCase):
    def test_split_does_not_depend_on_filesystem_listing_order(self):
        import os
        from unittest import mock
        with tempfile.TemporaryDirectory() as tmp:
            for c in ("a_class", "b_class"):
                (Path(tmp) / c).mkdir()
                for i in range(40):
                    Image.new("RGB", (8, 8), (i, i, i)).save(Path(tmp) / c / f"n{i:04d}.jpg")
            normal = recreate_notebook_split(tmp)
            real = os.listdir
            with mock.patch("os.listdir", lambda d: list(reversed(real(d)))):   # a filesystem that lists backwards
                reversed_ = recreate_notebook_split(tmp)
            self.assertEqual(list(normal.test_paths), list(reversed_.test_paths))
            self.assertEqual(list(normal.val_paths), list(reversed_.val_paths))


if __name__ == "__main__":
    unittest.main()
