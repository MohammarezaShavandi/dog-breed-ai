"""Aggregate real training/evaluation artifacts into one model_report.json for the website.

Every value is read from a file written by train.py / evaluate.py / export.py. If a source file is
missing the section is null and listed under "missing" so the UI can show "Not provided".
"""
from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

from .config import load_config, resolve

SCHEMA_VERSION = 1
PLOT_FILES = {"loss_curve": "loss_curve.png", "acc_curve": "acc_curve.png",
              "confusion_matrix": "confusion_matrix.png", "per_class_f1": "per_class_f1.png",
              "class_distribution": "class_distribution.png"}


def _read(path: Path):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else None


def build_report(artifacts: Path) -> dict:
    m = artifacts / "metrics"
    run, hist = _read(m / "run_info.json"), _read(m / "history.json")
    test, splits = _read(m / "test_metrics.json"), _read(m / "splits_summary.json")
    bench, export = _read(m / "inference_benchmark.json"), _read(m / "export_report.json")
    labels = _read(artifacts / "labels.json")
    reported, audit = _read(m / "notebook_reported.json"), _read(m / "leakage_audit.json")  # optional (Keras import path)

    missing, warnings = [], []
    for name, val in (("training_run", run), ("history", hist), ("test_metrics", test), ("dataset_summary", splits),
                      ("inference_benchmark", bench), ("export_report", export), ("labels", labels)):
        if val is None:
            missing.append(name)
    if run and run["training"].get("limit_batches"):
        warnings.append(f"Training used limit_batches={run['training']['limit_batches']}: a smoke test, "
                        "metrics are not representative.")
    status = "untrained" if run is None else ("partial" if test is None else "complete")

    evaluation = None
    if test:
        evaluation = {k: v for k, v in test.items() if k not in ("confusion_matrix",)}
        evaluation["confusion_matrix"] = test["confusion_matrix"]
    plots = {k: f"plots/{v}" for k, v in PLOT_FILES.items() if (artifacts / "plots" / v).exists()}

    return {
        "schema_version": SCHEMA_VERSION,
        "status": status,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "warnings": warnings,
        "missing": missing,
        "model": run["model"] if run else None,
        "dataset": ({"name": "Stanford Dogs", **splits} if splits else None),
        "preprocessing": run["preprocessing"] if run else None,
        "augmentation": run["augmentation"] if run else None,
        "training": run["training"] if run else None,
        "environment": run["environment"] if run else None,
        "history": hist,
        "evaluation": evaluation,
        "reported_in_notebook": reported,
        "dataset_audit": audit,
        "inference": {"benchmark": bench, "export": export} if (bench or export) else None,
        "plots": plots,
    }


def render_markdown(r: dict) -> str:
    L = [f"# Model report ({r['status']})", f"Generated: {r['generated_at']}", ""]
    for w in r["warnings"]:
        L.append(f"> WARNING: {w}")
    if r["model"]:
        mo = r["model"]
        L += ["## Model", f"- Architecture: {mo['arch']}", f"- Parameters: {mo['num_parameters']:,}",
              f"- Input: {r['preprocessing'].get('input_size') or r['preprocessing'].get('crop')} px square", ""]
    if r["evaluation"]:
        e = r["evaluation"]
        L += ["## Test-set evaluation", f"- Samples: {e['num_samples']}", f"- Accuracy: {e['accuracy']:.4f}"]
        for k in ("top3_accuracy", "top5_accuracy", "macro_precision", "macro_recall", "macro_f1", "weighted_f1"):
            if k in e:
                L.append(f"- {k}: {e[k]:.4f}")
        L.append("")
    if r.get("reported_in_notebook"):
        n = r["reported_in_notebook"]
        L += ["## Reported by the training notebook (not recomputed here)",
              f"- Test accuracy: {n['final_test_accuracy']} on {n['num_samples']} images", ""]
    if r.get("dataset_audit"):
        a = r["dataset_audit"]
        L += ["## Duplicate audit", f"- Test images with a byte-identical copy in train/val: "
              f"{a['test_images_with_copy_in_train_or_val']} of {a['test_images']}",
              f"- Accuracy excluding those: "
              + (f"{a['test_accuracy_excluding_duplicates']:.4f}" if a["test_accuracy_excluding_duplicates"] is not None else "n/a (no unique test images)")
              + f" (n={a['test_images_excluding_duplicates']})", ""]
    if r["missing"]:
        L.append("Not provided: " + ", ".join(r["missing"]))
    return "\n".join(L) + "\n"


def write_report(artifacts: Path) -> dict:
    report = build_report(artifacts)
    out = artifacts / "reports"
    out.mkdir(parents=True, exist_ok=True)
    (out / "model_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    (out / "model_report.md").write_text(render_markdown(report), encoding="utf-8")
    return report


def main() -> None:
    ap = argparse.ArgumentParser(description="Build model_report.json from training artifacts")
    ap.add_argument("--config", default="configs/training_config.yaml")
    args = ap.parse_args()
    cfg = load_config(args.config)
    rep = write_report(resolve(cfg["output"]["dir"]))
    print(f"report status: {rep['status']}  missing: {rep['missing']}")


if __name__ == "__main__":
    main()
