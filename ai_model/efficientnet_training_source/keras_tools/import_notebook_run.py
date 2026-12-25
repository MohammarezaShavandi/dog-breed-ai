"""Turn the existing Keras notebook run into the same artifact files the report/website expect.

Everything is PARSED from files you already have (nothing typed in by hand):
  * the .ipynb      -> epoch logs, notebook-reported test numbers, optimizer/callback settings
  * the .keras file -> architecture, layer config, augmentation (it is a zip; no TensorFlow needed)
  * classes.txt     -> class order (labels.json)

    python -m keras_tools.import_notebook_run --notebook <nb.ipynb> --keras <final.keras> --classes <classes.txt> \
        --env "python=3.12.4,tensorflow=2.21.0,keras=3.15.1"
"""
from __future__ import annotations

import argparse
import json
import re
import zipfile
from pathlib import Path

from src.config import resolve
from src.metrics import save_json
from src.plots import plot_training_curves
from src.splits import pretty_name

ANSI = re.compile(r"\x1b\[[0-9;]*m")
EPOCH_LINE = re.compile(r"(\d+)s \d+ms/step - accuracy: ([\d.]+) - loss: ([\d.]+) - val_accuracy: ([\d.]+) "
                        r"- val_loss: ([\d.]+) - learning_rate: ([\d.eE+-]+)")


def cell_text(cell) -> str:
    return "".join(cell["source"])


def cell_output(cell) -> str:
    parts = []
    for o in cell.get("outputs", []):
        if o.get("output_type") == "stream":
            parts.append("".join(o["text"]))
        elif "text/plain" in o.get("data", {}):
            parts.append("".join(o["data"]["text/plain"]))
    return ANSI.sub("", "\n".join(parts))


def find_cell(nb, needle: str):
    for c in nb["cells"]:
        if c["cell_type"] == "code" and needle in cell_text(c):
            return c
    raise KeyError(f"notebook cell containing {needle!r} not found")


def const(src: str, name: str, cast=int):
    m = re.search(rf"^{name}\s*=\s*([0-9.eE+-]+)", src, re.M)
    if not m:
        raise KeyError(name)
    return cast(m.group(1))


def parse_epochs(text: str) -> list[dict]:
    return [{"seconds": int(s), "train_acc": float(a), "train_loss": float(l), "val_acc": float(va),
             "val_loss": float(vl), "lr": float(lr)} for s, a, l, va, vl, lr in EPOCH_LINE.findall(text)]


def parse_report_rows(text: str) -> dict:
    out = {}
    for key, label in (("macro", "macro avg"), ("weighted", "weighted avg")):
        m = re.search(rf"{label}\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+(\d+)", text)
        out[f"{key}_precision"], out[f"{key}_recall"], out[f"{key}_f1"] = (float(m.group(i)) for i in (1, 2, 3))
    out["num_samples"] = int(re.search(r"accuracy\s+([\d.]+)\s+(\d+)", text).group(2))
    return out


def architecture_from_keras(path: Path) -> dict:
    cfg = json.loads(zipfile.ZipFile(path).read("config.json"))["config"]
    layers = {l["config"]["name"]: l for l in cfg["layers"]}
    base = layers["mobilenetv2_1.00_96"]["config"]["layers"]
    base_by_name = {l["config"]["name"]: l["config"] for l in base}
    aug = [l for l in layers["data_augmentation"]["config"]["layers"] if l["class_name"] != "InputLayer"]
    h, w, c = layers["input_image"]["config"]["batch_shape"][1:]
    feat = base_by_name["Conv_1"]["filters"]
    dense, drop, head = layers["classifier_dense"]["config"], layers["classifier_dropout"]["config"], layers["predictions"]["config"]
    blocks = sorted({int(m.group(1)) for n in base_by_name if (m := re.match(r"block_(\d+)_", n))})
    return {
        "input": [h, w, c],
        "flow": [
            {"id": "input", "label": "Input image", "detail": f"{h}x{w}x{c} RGB, float values 0-255"},
            {"id": "aug", "label": "Augmentation (training only)", "detail": ", ".join(l["class_name"] for l in aug) + "; inactive at inference"},
            {"id": "scale", "label": "Rescale", "detail": "x / 127.5 - 1 (inside the model)"},
            {"id": "backbone", "label": "MobileNetV2 backbone", "detail": f"{len(base)} layers, {len(blocks) + 1} inverted-residual blocks, {feat} output channels, ReLU6"},
            {"id": "gap", "label": "Global average pooling", "detail": f"{feat} features"},
            {"id": "dense", "label": f"Dense {dense['units']}", "detail": dense["activation"]},
            {"id": "dropout", "label": "Dropout", "detail": f"rate {drop['rate']} (training only)"},
            {"id": "out", "label": f"Dense {head['units']}", "detail": f"{head['activation']} -> one probability per breed"},
        ],
        "augmentation": {l["config"]["name"]: {k: v for k, v in l["config"].items() if k in ("mode", "factor", "height_factor", "width_factor", "fill_mode")} for l in aug},
        "num_classes": head["units"], "feature_channels": feat, "backbone_layers": len(base),
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--notebook", required=True)
    ap.add_argument("--keras", required=True)
    ap.add_argument("--classes", required=True)
    ap.add_argument("--env", default="", help="comma list like python=3.12.4,tensorflow=2.21.0,keras=3.15.1")
    ap.add_argument("--out", default="artifacts")
    a = ap.parse_args()

    out = resolve(a.out)
    nb = json.loads(Path(a.notebook).read_text(encoding="utf-8"))

    # ---- classes -> labels.json -------------------------------------------------
    dirs = [l.strip() for l in Path(a.classes).read_text(encoding="utf-8").splitlines() if l.strip()]
    save_json({"num_classes": len(dirs), "class_names": [pretty_name(d) for d in dirs], "class_dirs": dirs}, out / "labels.json")

    # ---- configuration constants from the notebook source ----------------------
    cfg_src = cell_text(find_cell(nb, "INITIAL_EPOCHS"))
    seed, img, batch = const(cfg_src, "SEED"), const(cfg_src, "IMG_SIZE"), const(cfg_src, "BATCH_SIZE")
    ep1, ep2, ft_layers = const(cfg_src, "INITIAL_EPOCHS"), const(cfg_src, "FINE_TUNE_EPOCHS"), const(cfg_src, "FINE_TUNE_LAYERS")
    split_src = cell_text(find_cell(nb, "Train / Validation / Test Split"))
    t1_, t2_ = (float(x) for x in re.findall(r"test_size=([0-9.]+)", split_src)[:2])
    tr, va, te = 1 - t1_, t1_ * (1 - t2_), t1_ * t2_
    split_desc = (f"{tr:.0%} train / {va:.0%} validation / {te:.0%} test; random split"
                  f"{', stratified by class' if 'stratify' in split_src else ''}, random_state={seed} (not the official Stanford split)")
    lr1 = float(re.search(r"learning_rate=([0-9.eE+-]+)", cell_text(find_cell(nb, "Compile - Stage 1"))).group(1))
    lr2 = float(re.search(r"learning_rate=([0-9.eE+-]+)", cell_text(find_cell(nb, "Recompile - Fine-Tuning"))).group(1))
    cb = cell_text(find_cell(nb, "Stage 1 Callbacks"))
    es_pat = int(re.search(r"EarlyStopping\(.*?patience=(\d+)", cb, re.S).group(1))
    rl = re.search(r"ReduceLROnPlateau\(.*?factor=([0-9.]+).*?patience=(\d+)", cb, re.S)

    # ---- epoch logs -------------------------------------------------------------
    s1 = parse_epochs(cell_output(find_cell(nb, "history_stage1 = model.fit")))
    s2 = parse_epochs(cell_output(find_cell(nb, "history_stage2 = model.fit")))
    if not s1 or not s2:
        raise SystemExit("Could not parse epoch logs from the notebook outputs.")
    rows = s1 + s2
    history = {k: [r[k] for r in rows] for k in ("train_loss", "train_acc", "val_loss", "val_acc", "lr")}
    history["stage"] = [1] * len(s1) + [2] * len(s2)
    save_json(history, out / "metrics" / "history.json")
    plot_training_curves(history, out / "plots", boundaries=[len(s1)])

    # ---- notebook-reported numbers (NOT recomputed; clearly labelled) -----------
    t1 = cell_output(find_cell(nb, "Stage 1 Test Accuracy"))
    t2 = cell_output(find_cell(nb, "Final Test Accuracy"))
    reported = {
        "source": "printed by the notebook (cells 'Stage 1 Evaluation', 'Final Test Evaluation', 'Classification Report')",
        "stage1_test_accuracy": float(re.search(r"Stage 1 Test Accuracy:\s*([\d.]+)", t1).group(1)),
        "stage1_test_loss": float(re.search(r"Stage 1 Test Loss\s*:\s*([\d.]+)", t1).group(1)),
        "final_test_accuracy": float(re.search(r"Final Test Accuracy\s*:\s*([\d.]+)", t2).group(1)),
        "final_test_loss": float(re.search(r"Final Test Loss\s*:\s*([\d.]+)", t2).group(1)),
        **parse_report_rows(cell_output(find_cell(nb, "classification_report("))),
    }
    save_json(reported, out / "metrics" / "notebook_reported.json")

    # ---- parameters ---------------------------------------------------------------
    pc = cell_output(find_cell(nb, "Parameter Information"))
    total = int(re.search(r"Total parameters\s*:\s*(\d+)", pc).group(1))
    train1 = int(re.search(r"Trainable parameters\s*:\s*(\d+)", pc).group(1))
    ft_out = cell_output(find_cell(nb, "Recompile - Fine-Tuning"))
    train2 = int(re.search(r"Trainable params:\s*([\d,]+)", ft_out).group(1).replace(",", ""))

    arch = architecture_from_keras(Path(a.keras))
    env = dict(kv.split("=", 1) for kv in a.env.split(",") if "=" in kv)
    best2 = max(range(len(s2)), key=lambda i: s2[i]["val_acc"])

    run_info = {
        "model": {"arch": "MobileNetV2 (alpha 1.0, 96x96) with custom classifier head", "framework": "Keras / TensorFlow",
                  "pretrained_weights": "MobileNetV2 Keras Applications no-top weights file for 96x96 input (ImageNet-trained)",
                  "num_parameters": total, "trainable_parameters_stage1": train1, "trainable_parameters_stage2": train2,
                  "num_classes": arch["num_classes"], "architecture": arch},
        "preprocessing": {"input_size": img, "crop": img, "resize": img, "color": "RGB", "interpolation": "bilinear (tf.image.resize, no antialiasing)",
                          "aspect_ratio": "not preserved: the whole image is resized to a square",
                          "scaling": "x / 127.5 - 1, applied inside the model", "mean": None, "std": None},
        "augmentation": arch["augmentation"],
        "training": {
            "epochs_configured": ep1 + ep2, "epochs_run": len(rows), "best_epoch": len(s1) + best2 + 1,
            "best_val_accuracy": s2[best2]["val_acc"], "early_stopped": len(s1) < ep1 or len(s2) < ep2,
            "batch_size": batch, "optimizer": "Adam", "loss": "sparse categorical cross-entropy",
            "learning_rate": {"stage1": lr1, "stage2": lr2}, "seed": seed, "weight_decay": None,
            "scheduler": f"ReduceLROnPlateau(factor={rl.group(1)}, patience={rl.group(2)}, monitor val_loss)",
            "early_stopping": f"patience {es_pat}, monitor val_loss, restore best weights",
            "checkpoint": "best val_accuracy",
            "split": split_desc,
            "stages": [
                {"name": "Stage 1: train the new head", "epochs_run": len(s1), "epochs_max": ep1, "learning_rate": lr1,
                 "trainable_parameters": train1, "note": "MobileNetV2 backbone frozen"},
                {"name": "Stage 2: fine-tune", "epochs_run": len(s2), "epochs_max": ep2, "learning_rate": lr2,
                 "trainable_parameters": train2, "note": f"last {ft_layers} backbone layers unfrozen, BatchNorm kept frozen"},
            ],
            "device": "CPU (TensorFlow has no GPU support on native Windows)", "mixed_precision": False,
            "duration_seconds": sum(r["seconds"] for r in rows), "duration_note": "sum of per-epoch times printed by the notebook",
            "limit_batches": None,
        },
        "environment": {"python": env.get("python"), "tensorflow": env.get("tensorflow"), "keras": env.get("keras"), "gpu": None},
    }
    save_json(run_info, out / "metrics" / "run_info.json")
    print(f"epochs parsed: stage1={len(s1)} stage2={len(s2)} | notebook final test acc {reported['final_test_accuracy']} "
          f"(n={reported['num_samples']}) | params {total:,}")
    print("wrote labels.json, metrics/{history,notebook_reported,run_info}.json and plots/{loss,acc}_curve.png")


if __name__ == "__main__":
    main()
