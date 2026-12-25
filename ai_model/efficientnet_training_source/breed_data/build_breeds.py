"""Validate breeds.psv against the model's labels and write frontend/src/data/breeds.json.

    python -m breed_data.build_breeds            (run from ai_model/)

Fails loudly if a breed the model can predict has no profile, or a profile names a breed the model does not have.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
SIZES = ("Toy", "Small", "Medium", "Large", "Giant")


def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")  # identical to slugify() in the frontend


def parse_psv(path: Path) -> list[dict]:
    rows = []
    for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip() or line.startswith("#"):
            continue
        parts = [p.strip() for p in line.split("|")]
        if len(parts) not in (7, 8):
            raise ValueError(f"{path.name}:{n}: expected 7 or 8 '|'-separated fields, got {len(parts)}")
        name, origin, size, temperament, physical, home, description, *rest = parts
        if size not in SIZES:
            raise ValueError(f"{path.name}:{n} ({name}): size must be one of {SIZES}, got {size!r}")
        if rest and rest[0] != "wild":
            raise ValueError(f"{path.name}:{n} ({name}): 8th field must be 'wild' or absent")
        if not all([name, origin, temperament, physical, home, description]):
            raise ValueError(f"{path.name}:{n} ({name}): empty field")
        if len(description) > 260:
            raise ValueError(f"{path.name}:{n} ({name}): description longer than 260 characters")
        rows.append({"name": name, "origin": origin, "size": size, "temperament": [t.strip() for t in temperament.split(",")],
                     "physical": physical, "home": home, "description": description, "wild": bool(rest)})
    return rows


def build(psv: Path, labels_path: Path) -> list[dict]:
    labels = json.loads(labels_path.read_text(encoding="utf-8"))
    names, dirs = labels["class_names"], labels["class_dirs"]
    rows = parse_psv(psv)
    by_name = {r["name"]: r for r in rows}
    if len(by_name) != len(rows):
        dup = sorted({r["name"] for r in rows if [x["name"] for x in rows].count(r["name"]) > 1})
        raise ValueError(f"duplicate breed profiles: {dup}")
    missing, extra = [n for n in names if n not in by_name], [n for n in by_name if n not in names]
    if missing or extra:
        raise ValueError(f"profiles do not match the model labels. Missing: {missing}. Unknown: {extra}")
    out = []
    for name, class_dir in zip(names, dirs):  # same order as the model's class indices
        out.append({"name": name, "slug": slugify(name), "classDir": class_dir, **{k: v for k, v in by_name[name].items() if k != "name"}})
    slugs = [o["slug"] for o in out]
    if len(set(slugs)) != len(slugs):
        raise ValueError("slug collision between breeds")
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--psv", default=str(HERE / "breeds.psv"))
    ap.add_argument("--labels", default=str(HERE.parent / "artifacts" / "labels.json"))
    ap.add_argument("--out", default=str(HERE.parents[1] / "frontend" / "src" / "data" / "breeds.json"))
    a = ap.parse_args()
    data = build(Path(a.psv), Path(a.labels))
    Path(a.out).write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {len(data)} breed profiles to {a.out}")


if __name__ == "__main__":
    main()
