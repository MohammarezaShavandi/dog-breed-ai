import tempfile
import unittest
import warnings
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.io import savemat

from src import splits as S


def make_dataset(root: Path, n_classes=5, per_class=20, with_lists=True, seed=0):
    """Synthetic fixture living in a temp dir; used ONLY to test the splitting code."""
    rng = np.random.default_rng(seed)
    names = ["n02085620-Chihuahua", "n02097209-standard_schnauzer", "n02099601-golden_retriever",
             "n02106550-Rottweiler", "n02110806-basenji"][:n_classes]
    files, labels = [], []
    for ci, d in enumerate(names):
        (root / "Images" / d).mkdir(parents=True)
        for i in range(per_class):
            fn = f"{d.split('-')[0]}_{i}.jpg"
            Image.fromarray(rng.integers(0, 255, (16, 16, 3), dtype=np.uint8)).save(root / "Images" / d / fn)
            files.append(f"{d}/{fn}")
            labels.append(ci + 1)
    if with_lists:
        idx = np.arange(len(files))
        test_idx = idx[idx % per_class >= per_class - 6]   # last 6 per class -> official test
        train_idx = np.setdiff1d(idx, test_idx)
        for name, sel in (("train_list.mat", train_idx), ("test_list.mat", test_idx)):
            savemat(root / name, {"file_list": np.array([[files[i]] for i in sel], dtype=object),
                                  "labels": np.array([[labels[i]] for i in sel])})
    return names, files


class SplitTests(unittest.TestCase):
    def test_pretty_name(self):
        self.assertEqual(S.pretty_name("n02085620-Chihuahua"), "Chihuahua")
        self.assertEqual(S.pretty_name("n02097209-standard_schnauzer"), "Standard schnauzer")

    def test_official_lists_stratified_val_and_no_overlap(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            names, _ = make_dataset(root)
            sp = S.build_splits(root, val_fraction=0.2, seed=1)
            self.assertEqual(sp.class_dirs, sorted(names))
            self.assertEqual(len(sp.test), 5 * 6)
            self.assertEqual(len(sp.train) + len(sp.val), 5 * 14)
            self.assertEqual(len(sp.val), 5 * 14 * 0.2)
            # stratified: every class present in val, per-class counts differ by at most 1 (14 samples / 5 classes)
            counts = np.bincount([s[1] for s in sp.val], minlength=5)
            self.assertGreater(counts.min(), 0)
            self.assertLessEqual(counts.max() - counts.min(), 1)
            S.assert_no_leakage(sp)
            self.assertEqual(S.assert_no_content_duplicates(sp, root / "Images"), 100)

    def test_deterministic_for_same_seed(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            make_dataset(root)
            a, b = S.build_splits(root, 0.2, 7), S.build_splits(root, 0.2, 7)
            self.assertEqual(a.val, b.val)
            self.assertNotEqual(a.val, S.build_splits(root, 0.2, 8).val)

    def test_leakage_detected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            make_dataset(root)
            sp = S.build_splits(root, 0.2, 1)
            sp.test.append(sp.train[0])
            with self.assertRaises(S.LeakageError):
                S.assert_no_leakage(sp)

    def test_identical_content_across_splits_detected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            make_dataset(root)
            sp = S.build_splits(root, 0.2, 1)
            src, dst = root / "Images" / sp.train[0][0], root / "Images" / sp.test[0][0]
            dst.write_bytes(src.read_bytes())        # same bytes, different file name
            with self.assertRaises(S.LeakageError):
                S.assert_no_content_duplicates(sp, root / "Images")

    def test_fallback_without_lists(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            make_dataset(root, with_lists=False)
            with warnings.catch_warnings(record=True):
                warnings.simplefilter("always")
                sp = S.build_splits(root, 0.15, 3)
            self.assertEqual(len(sp.train) + len(sp.val) + len(sp.test), 100)
            self.assertEqual(len(sp.test), 15)
            S.assert_no_leakage(sp)

    def test_dedupe_removes_duplicates_so_no_leakage(self):
        for lists in (False, True):
            with tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                make_dataset(root, with_lists=lists)
                imgs = sorted((root / "Images").rglob("*.jpg"))
                for k in range(0, 10, 2):               # 5 pairs of listed files made byte-identical (same class)
                    imgs[k + 1].write_bytes(imgs[k].read_bytes())
                with warnings.catch_warnings():
                    warnings.simplefilter("ignore")
                    sp = S.build_splits(root, 0.2, 1, dedupe=True)
                    S.assert_no_content_duplicates(sp, root / "Images")     # must not raise
                self.assertEqual(sp.removed_duplicates, 5)

    def test_save_load_roundtrip_and_summary(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            make_dataset(root)
            sp = S.build_splits(root, 0.2, 1)
            S.save_splits(sp, root / "splits.json")
            S.save_labels(sp, root / "labels.json")
            self.assertEqual(S.load_splits(root / "splits.json").val, sp.val)
            summ = sp.summary()
            self.assertEqual(summ["total_images"], 100)
            self.assertEqual(summ["splits"]["test"]["per_class_min"], 6)


if __name__ == "__main__":
    unittest.main()
