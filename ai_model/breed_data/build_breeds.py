"""Validate breeds.psv (English) + breeds_fa.psv (Persian) against the model's labels and write frontend/src/data/breeds.json.

    python -m breed_data.build_breeds            (run from ai_model/)

Fails loudly if a breed the model can predict has no profile in either language, a profile names a breed the model does not
have, a rating is invalid, or a Persian field contains no Persian text.
"""
from __future__ import annotations

import argparse
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
SIZES = ("Toy", "Small", "Medium", "Large", "Giant")
ENERGY = ("low", "moderate", "high", "very-high")
GROOMING = ("low", "moderate", "high")
LIVING = ("apartment", "adaptable", "house", "rural", "wild")
WEATHER = ("cold-sensitive", "cold-loving", "heat-sensitive", "-")
PERSIAN = re.compile(r"[\u0600-\u06FF]")


def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")  # identical to slugify() in the frontend


def _rows(path: Path):
    for n, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if line.strip() and not line.startswith("#"):
            yield n, [p.strip() for p in line.split("|")]


def _split_list(s: str) -> list[str]:
    return [t.strip() for t in re.split(r"[,،]", s) if t.strip()]


def parse_en(path: Path) -> list[dict]:
    out = []
    for n, p in _rows(path):
        if len(p) not in (10, 11):
            raise ValueError(f"{path.name}:{n}: expected 10 or 11 '|'-separated fields, got {len(p)}")
        name, origin, size, energy, grooming, living, weather, temperament, physical, description, *rest = p
        for label, value, allowed in (("size", size, SIZES), ("energy", energy, ENERGY), ("grooming", grooming, GROOMING),
                                      ("living", living, LIVING), ("weather", weather, WEATHER)):
            if value not in allowed:
                raise ValueError(f"{path.name}:{n} ({name}): {label} must be one of {allowed}, got {value!r}")
        if rest and rest[0] != "wild":
            raise ValueError(f"{path.name}:{n} ({name}): 11th field must be 'wild' or absent")
        if bool(rest) != (living == "wild"):
            raise ValueError(f"{path.name}:{n} ({name}): the 'wild' flag and living=wild must go together")
        if not all([name, origin, temperament, physical, description]):
            raise ValueError(f"{path.name}:{n} ({name}): empty field")
        if not 80 <= len(description) <= 420:
            raise ValueError(f"{path.name}:{n} ({name}): description length {len(description)} outside 80-420")
        out.append({"name": name, "size": size, "energy": energy, "grooming": grooming, "living": living, "weather": weather, "wild": bool(rest),
                    "en": {"origin": origin, "temperament": _split_list(temperament), "physical": physical, "description": description}})
    return out


def parse_fa(path: Path) -> dict[str, dict]:
    out = {}
    for n, p in _rows(path):
        if len(p) != 6:
            raise ValueError(f"{path.name}:{n}: expected 6 '|'-separated fields, got {len(p)}")
        key, name_fa, origin, temperament, physical, description = p
        for label, value in (("name", name_fa), ("origin", origin), ("temperament", temperament), ("physical", physical), ("description", description)):
            if not PERSIAN.search(value):
                raise ValueError(f"{path.name}:{n} ({key}): {label} contains no Persian text: {value[:40]!r}")
        if not 60 <= len(description) <= 520:
            raise ValueError(f"{path.name}:{n} ({key}): description length {len(description)} outside 60-520")
        if key in out:
            raise ValueError(f"{path.name}:{n}: duplicate breed {key!r}")
        out[key] = {"name": name_fa, "origin": origin, "temperament": _split_list(temperament), "physical": physical, "description": description}
    return out


def build(en_path: Path, fa_path: Path, labels_path: Path) -> list[dict]:
    labels = json.loads(labels_path.read_text(encoding="utf-8"))
    names, dirs = labels["class_names"], labels["class_dirs"]
    en = parse_en(en_path)
    fa = parse_fa(fa_path)
    en_by = {r["name"]: r for r in en}
    if len(en_by) != len(en):
        raise ValueError(f"duplicate English profiles: {sorted({r['name'] for r in en if [x['name'] for x in en].count(r['name']) > 1})}")
    for label, have in (("English", set(en_by)), ("Persian", set(fa))):
        missing, extra = [n for n in names if n not in have], sorted(have - set(names))
        if missing or extra:
            raise ValueError(f"{label} profiles do not match the model labels. Missing: {missing}. Unknown: {extra}")
    out = []
    for name, class_dir in zip(names, dirs):  # same order as the model's class indices
        r = en_by[name]
        if len(r["en"]["temperament"]) != len(fa[name]["temperament"]):
            raise ValueError(f"{name}: English and Persian temperament lists differ in length")
        out.append({"name": name, "slug": slugify(name), "classDir": class_dir, **{k: v for k, v in r.items() if k != "name"}, "fa": fa[name]})
    slugs = [o["slug"] for o in out]
    if len(set(slugs)) != len(slugs):
        raise ValueError("slug collision between breeds")
    return out


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--en", default=str(HERE / "breeds.psv"))
    ap.add_argument("--fa", default=str(HERE / "breeds_fa.psv"))
    ap.add_argument("--labels", default=str(HERE.parent / "artifacts" / "labels.json"))
    ap.add_argument("--out", default=str(HERE.parents[1] / "frontend" / "src" / "data" / "breeds.json"))
    a = ap.parse_args()
    data = build(Path(a.en), Path(a.fa), Path(a.labels))
    Path(a.out).write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {len(data)} bilingual breed profiles to {a.out}")


if __name__ == "__main__":
    main()
