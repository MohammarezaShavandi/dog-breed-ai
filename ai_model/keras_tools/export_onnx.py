"""Export the Keras model to ONNX for the web backend, then PROVE the exported model matches.

    python -m keras_tools.export_onnx --model <stanford_dogs_final.keras> --data <.../images/Images> \
        --classes <stanford_dogs_classes.txt> --to-backend ../backend/app/models

What it does
 1. Builds an inference-only copy (Rescaling x/127.5-1 -> backbone -> head) that reuses the trained layers, and checks it
    gives the same probabilities as the full model (the full model also contains training-only augmentation layers).
 2. model.export(format="onnx")  (Keras >= 3.8; the TensorFlow backend uses tf2onnx under the hood).
 3. Compares ONNX Runtime vs Keras on real validation images, both with the notebook's TF pipeline and with the
    backend's own preprocessing code (this is the check that decides if the web app will behave like the notebook).
 4. Measures CPU latency and file size; writes the bundle the backend loads.
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
from pathlib import Path

os.environ.setdefault("KERAS_BACKEND", "tensorflow")
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")

import numpy as np  # noqa: E402

from keras_tools.evaluate_keras import IMG_SIZE, predict_probs  # noqa: E402
from keras_tools.notebook_split import recreate_notebook_split  # noqa: E402
from src.config import resolve  # noqa: E402
from src.metrics import save_json  # noqa: E402
from src.onnx_utils import benchmark_latency, session  # noqa: E402
from src.report import write_report  # noqa: E402

SPEC = {"mode": "squash", "size": IMG_SIZE, "interpolation": "bilinear_tf", "mean": None, "std": None,
        "layout": "NHWC", "model_output": "probabilities"}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", required=True)
    ap.add_argument("--data", required=True)
    ap.add_argument("--classes", required=True)
    ap.add_argument("--out", default="artifacts")
    ap.add_argument("--n", type=int, default=200, help="validation images used for the parity checks")
    ap.add_argument("--to-backend", default=None)
    a = ap.parse_args()
    out = resolve(a.out)
    bundle = out / "export"
    bundle.mkdir(parents=True, exist_ok=True)

    import keras
    sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))
    from app.services.image_service import PreprocessSpec, decode_image, preprocess  # the SAME code the server runs

    model = keras.saving.load_model(a.model, compile=False)
    sp = recreate_notebook_split(a.data)
    rng = np.random.default_rng(0)
    idx = rng.choice(len(sp.val_paths), size=min(a.n, len(sp.val_paths)), replace=False)
    files, y = sp.val_paths[idx], sp.val_labels[idx]

    # 1) inference-only model sharing the trained layers
    inp = keras.Input((IMG_SIZE, IMG_SIZE, 3), name="input_image")
    x = keras.layers.Rescaling(1.0 / 127.5, offset=-1.0, name="rescale")(inp)
    x = model.get_layer("mobilenetv2_1.00_96")(x, training=False)
    x = model.get_layer("global_average_pooling")(x)
    x = model.get_layer("classifier_dense")(x)
    x = model.get_layer("classifier_dropout")(x, training=False)
    inf = keras.Model(inp, model.get_layer("predictions")(x), name="stanford_dogs_inference")

    ref = predict_probs(model, files, 32)
    ref_inf = predict_probs(inf, files, 32)
    d_inf = float(np.abs(ref - ref_inf).max())
    print(f"inference-only copy vs full model: max abs probability diff {d_inf:.2e}")
    if d_inf > 1e-4:
        raise SystemExit("The inference-only copy differs from the full model; refusing to export.")

    # 2) export
    onnx_path = bundle / "model.onnx"
    try:
        inf.export(str(onnx_path), format="onnx")
    except Exception as exc:  # noqa: BLE001
        raise SystemExit(f"ONNX export failed: {type(exc).__name__}: {exc}\n"
                         "Try: python -m pip install -U tf2onnx onnx onnxruntime   (then rerun). If it still fails, send me this message.")

    # 3) parity
    sess = session(onnx_path)
    in_name = sess.get_inputs()[0].name
    print(f"onnx input {in_name} {sess.get_inputs()[0].shape} -> output {sess.get_outputs()[0].shape}")
    spec = PreprocessSpec.from_dict(SPEC)
    # (a) identical inputs (notebook's TF pipeline) -> isolates the model conversion
    import tensorflow as tf
    def tf_img(p):
        return tf.cast(tf.image.resize(tf.image.decode_jpeg(tf.io.read_file(p), channels=3), (IMG_SIZE, IMG_SIZE)), tf.float32).numpy()
    xa = np.stack([tf_img(str(p)) for p in files])
    pa = np.concatenate([sess.run(None, {in_name: xa[i:i + 32]})[0] for i in range(0, len(xa), 32)])
    # (b) backend preprocessing (PIL decode + numpy resize) -> what the website will really do
    xb = np.concatenate([preprocess(decode_image(Path(p).read_bytes(), max_pixels=10**9), spec) for p in files])
    pb = np.concatenate([sess.run(None, {in_name: xb[i:i + 32]})[0] for i in range(0, len(xb), 32)])
    report = {
        "onnx_input": {"name": in_name, "shape": [str(d) for d in sess.get_inputs()[0].shape]},
        "images_compared": int(len(files)),
        "keras_inference_copy_vs_full_model_max_diff": d_inf,
        "model_conversion": {"note": "same TF-preprocessed inputs into Keras and ONNX",
                             "max_abs_prob_diff": float(np.abs(ref - pa).max()),
                             "top1_agreement": float((ref.argmax(1) == pa.argmax(1)).mean())},
        "backend_preprocessing": {"note": "PIL decode + numpy bilinear_tf resize vs notebook TF pipeline",
                                  "max_abs_input_diff": float(np.abs(xa - xb).max()),
                                  "mean_abs_input_diff": float(np.abs(xa - xb).mean()),
                                  "max_abs_prob_diff": float(np.abs(ref - pb).max()),
                                  "top1_agreement": float((ref.argmax(1) == pb.argmax(1)).mean())},
        "val_accuracy_keras": float((ref.argmax(1) == y).mean()), "val_accuracy_backend_pipeline": float((pb.argmax(1) == y).mean()),
    }
    print(json.dumps({k: report[k] for k in ("model_conversion", "backend_preprocessing")}, indent=2))
    if report["model_conversion"]["top1_agreement"] < 0.99:
        raise SystemExit("ONNX model disagrees with Keras on identical inputs. Not writing the bundle.")

    # 4) benchmark + bundle
    bench = benchmark_latency(onnx_path, (1, IMG_SIZE, IMG_SIZE, 3))
    print(f"latency mean {bench['mean_ms']} ms, p95 {bench['p95_ms']} ms, file {bench['size_mb']} MB")
    save_json(bench, out / "metrics" / "inference_benchmark.json")
    save_json(report, out / "metrics" / "export_report.json")
    save_json(SPEC, bundle / "preprocessing.json")
    shutil.copy(out / "labels.json", bundle / "labels.json")
    rpt = write_report(out)
    print(f"report status: {rpt['status']}")

    if a.to_backend:
        dst = resolve(a.to_backend)
        dst.mkdir(parents=True, exist_ok=True)
        for f in ("model.onnx", "labels.json", "preprocessing.json"):
            shutil.copy(bundle / f, dst / f)
        shutil.copy(out / "reports" / "model_report.json", dst / "model_report.json")
        if (out / "plots").exists():
            shutil.copytree(out / "plots", dst / "plots", dirs_exist_ok=True)
        print(f"bundle copied to {dst}")


if __name__ == "__main__":
    main()
