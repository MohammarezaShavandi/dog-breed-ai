"""Re-evaluate the Keras model on the notebook's own held-out test split and write real, reproducible artifacts.

    python -m keras_tools.evaluate_keras --model <stanford_dogs_final.keras> --data <.../images/Images> \
        --classes <stanford_dogs_classes.txt>

Writes (under artifacts/): metrics/test_metrics.json, splits_summary.json, leakage_audit.json,
plots/{confusion_matrix,per_class_f1,class_distribution}.png and reports/model_report.json.
Run it with the Python environment that has TensorFlow (the one you used for the notebook).
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import time
from pathlib import Path

os.environ.setdefault("KERAS_BACKEND", "tensorflow")
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")

import numpy as np  # noqa: E402

from keras_tools.notebook_split import recreate_notebook_split  # noqa: E402
from src.config import resolve  # noqa: E402
from src.metrics import compute_metrics, save_json  # noqa: E402
from src.plots import plot_class_distribution, plot_confusion_matrix, plot_per_class_f1  # noqa: E402
from src.report import write_report  # noqa: E402
from src.splits import Splits, pretty_name  # noqa: E402

IMG_SIZE = 96


def md5(path: str) -> str:
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def notebook_match(accuracy: float, n: int, reported: dict) -> dict:
    """Is the re-evaluated accuracy the same number the notebook printed? (tolerance: 2 images)"""
    diff_images = abs(accuracy - reported["final_test_accuracy"]) * n
    return {"notebook_accuracy": reported["final_test_accuracy"], "recomputed_accuracy": accuracy,
            "difference_in_images": round(diff_images, 2),
            "consistent": bool(n == reported["num_samples"] and diff_images <= 2.5)}


def leakage_audit(trainval_paths, test_paths, hashes: dict, probs: np.ndarray, y: np.ndarray) -> dict:
    """Which test images have a byte-identical twin in train/val, and what is accuracy without them?"""
    trainval = {hashes[p] for p in trainval_paths}
    leaked = np.array([hashes[p] in trainval for p in test_paths], dtype=bool)
    correct = probs.argmax(1) == np.asarray(y)
    uniq = len(set(hashes.values()))
    return {"method": "MD5 of file bytes (exact duplicates only; near-duplicates are not detected)",
            "files_hashed": len(hashes), "unique_contents": uniq, "redundant_files_in_dataset": len(hashes) - uniq,
            "test_images": int(len(y)), "test_images_with_copy_in_train_or_val": int(leaked.sum()),
            "test_accuracy_all": float(correct.mean()),
            "test_images_excluding_duplicates": int((~leaked).sum()),
            "test_accuracy_excluding_duplicates": float(correct[~leaked].mean()) if (~leaked).any() else None}


def predict_probs(model, paths, batch: int) -> np.ndarray:
    import tensorflow as tf

    def load(path):  # identical to the notebook's load_image (no antialias, aspect ratio not kept)
        img = tf.image.decode_jpeg(tf.io.read_file(path), channels=3)
        return tf.cast(tf.image.resize(img, (IMG_SIZE, IMG_SIZE)), tf.float32)

    ds = tf.data.Dataset.from_tensor_slices(list(paths)).map(load, num_parallel_calls=tf.data.AUTOTUNE).batch(batch).prefetch(1)
    return model.predict(ds, verbose=0)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True)
    ap.add_argument("--data", required=True, help="folder that directly contains the 120 breed folders")
    ap.add_argument("--classes", required=True)
    ap.add_argument("--out", default="artifacts")
    ap.add_argument("--batch", type=int, default=64)
    ap.add_argument("--limit-test", type=int, default=None, help="smoke test on the first N test images (report is NOT written)")
    a = ap.parse_args()
    out = resolve(a.out)

    import keras
    sp = recreate_notebook_split(a.data)
    expected = [l.strip() for l in Path(a.classes).read_text(encoding="utf-8").splitlines() if l.strip()]
    if sp.classes != expected:
        raise SystemExit("Class folders on disk differ from the classes file (names or order). Stop: labels would be wrong.")
    print(f"split: train={len(sp.train_paths)} val={len(sp.val_paths)} test={len(sp.test_paths)}  (notebook: 14406 / 3087 / 3087)")

    model = keras.saving.load_model(a.model, compile=False)
    names = [pretty_name(c) for c in sp.classes]
    paths, y = sp.test_paths, sp.test_labels
    if a.limit_test:
        paths, y = paths[: a.limit_test], y[: a.limit_test]
    t0 = time.time()
    probs = predict_probs(model, paths, a.batch)
    print(f"predicted {len(paths)} images in {time.time() - t0:.1f}s")
    metrics = compute_metrics(y, probs, names)
    metrics["loss_recomputed"] = float(-np.mean(np.log(np.clip(probs[np.arange(len(y)), y], 1e-7, 1.0))))
    print(f"accuracy {metrics['accuracy']:.4f} | top3 {metrics['top3_accuracy']:.4f} | top5 {metrics['top5_accuracy']:.4f} "
          f"| macro-F1 {metrics['macro_f1']:.4f} | loss {metrics['loss_recomputed']:.4f}")
    if a.limit_test:
        print("limit-test run: nothing written.")
        return

    # ---- does this reproduce what the notebook reported? ---------------------------------
    rep_path = out / "metrics" / "notebook_reported.json"
    if rep_path.exists():
        metrics["matches_notebook"] = notebook_match(metrics["accuracy"], len(y), json.loads(rep_path.read_text()))
        if metrics["matches_notebook"]["consistent"]:
            print("MATCHES the notebook's reported test accuracy (split reproduced).")
        else:
            print("WARNING: does not match the notebook's number. The split was probably not reproduced (different sklearn "
                  "version or file order). Do not trust these metrics; run in the same Python environment as the notebook.")

    # ---- duplicate audit: identical files across splits ----------------------------------
    print("hashing all images for the duplicate audit ...")
    hashes = {p: md5(p) for p in np.concatenate([sp.train_paths, sp.val_paths, sp.test_paths])}
    audit = leakage_audit(np.concatenate([sp.train_paths, sp.val_paths]), sp.test_paths, hashes, probs, y)
    print(f"duplicates: {audit['redundant_files_in_dataset']} redundant files; {audit['test_images_with_copy_in_train_or_val']} "
          f"test images also exist in train/val; accuracy without them: {audit['test_accuracy_excluding_duplicates']:.4f}")

    # ---- write artifacts ----------------------------------------------------------------
    rel = lambda ps, ls: [(os.path.relpath(p, a.data).replace("\\", "/"), int(l)) for p, l in zip(ps, ls)]  # noqa: E731
    splits = Splits(rel(sp.train_paths, sp.train_labels), rel(sp.val_paths, sp.val_labels), rel(sp.test_paths, sp.test_labels),
                    sp.classes, names, "notebook split: random stratified 70/15/15, random_state=42 (not the official Stanford split)")
    summary = splits.summary()
    save_json(summary, out / "metrics" / "splits_summary.json")
    save_json(metrics, out / "metrics" / "test_metrics.json")
    save_json(audit, out / "metrics" / "leakage_audit.json")
    plot_confusion_matrix(metrics["confusion_matrix"], names, out / "plots" / "confusion_matrix.png")
    plot_per_class_f1(metrics["per_class"], out / "plots" / "per_class_f1.png")
    plot_class_distribution(summary, out / "plots" / "class_distribution.png")
    rpt = write_report(out)
    print(f"report status: {rpt['status']}  missing: {rpt['missing']}")


if __name__ == "__main__":
    main()
