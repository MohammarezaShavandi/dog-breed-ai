"""Pick one good reference photo per breed from your local Stanford Dogs copy and write the website's image files.

    python -m breed_data.pick_breed_images --data "C:/.../images/Images"     (run from ai_model/)

Outputs
  frontend/public/breeds/<slug>.jpg   640x480, one per breed (120)
  frontend/public/images/hero-dog.jpg, dog-2.jpg, dog-3.jpg   for the home page
  artifacts/breed_contact_sheet.jpg   all 120 thumbnails with names: LOOK AT IT and replace bad picks
  frontend/public/breeds/manifest.json   which source file each pick came from

How a photo is chosen (heuristic, no model involved): sharpness, resolution, a landscape-friendly aspect ratio,
reasonable brightness and contrast. It cannot tell if a photo shows two dogs or a person, so review the contact sheet.
Override any pick:  --pick golden-retriever=n02099601_1234.jpg
Licence note: Stanford Dogs photos come from ImageNet (non-commercial research/education terms). Fine for a private or
portfolio demo; replace them with photos you have rights to before any commercial or wide public launch.
"""
from __future__ import annotations

import argparse
import json
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageOps

EXTS = {".jpg", ".jpeg", ".png"}
HERE = Path(__file__).resolve().parent


def score_image(img: Image.Image) -> float:
    w, h = img.size
    g = np.asarray(ImageOps.grayscale(img).resize((256, max(8, round(256 * h / w)))), dtype=np.float32)
    lap = 4 * g[1:-1, 1:-1] - g[:-2, 1:-1] - g[2:, 1:-1] - g[1:-1, :-2] - g[1:-1, 2:]
    sharp = math.log1p(float(lap.var()))
    res = min(1.0, min(w, h) / 360)
    ar = w / h
    ar_pen = 1.0 if 1.15 <= ar <= 1.55 else 0.7 if (0.9 <= ar < 1.15 or 1.55 < ar <= 1.9) else 0.4
    lum_pen = 1.0 if 70 <= g.mean() <= 185 else 0.6
    contrast = min(1.0, float(g.std()) / 45)
    return sharp * res * ar_pen * lum_pen * contrast


def cover_crop(img: Image.Image, w: int, h: int, y_bias: float = 0.4) -> Image.Image:
    """Resize to fill w x h and crop; y_bias<0.5 keeps more of the top (heads) than the bottom."""
    iw, ih = img.size
    scale = max(w / iw, h / ih)
    img = img.resize((max(w, round(iw * scale)), max(h, round(ih * scale))), Image.LANCZOS)
    left = (img.width - w) // 2
    top = round((img.height - h) * y_bias)
    return img.crop((left, top, left + w, top + h))


def candidates(folder: Path, sample: int, seed: int) -> list[Path]:
    files = sorted(p for p in folder.iterdir() if p.suffix.lower() in EXTS)
    random.Random(seed).shuffle(files)
    return files[:sample]


def pick_for_breed(folder: Path, sample: int = 80, seed: int = 42) -> tuple[Path, float, tuple[int, int]]:
    best = None
    for p in candidates(folder, sample, seed):
        try:
            with Image.open(p) as im:
                im = ImageOps.exif_transpose(im).convert("RGB")
                s = score_image(im)
                if best is None or s > best[1]:
                    best = (p, s, im.size)
        except OSError:
            continue
    if best is None:
        raise FileNotFoundError(f"no readable images in {folder}")
    return best


def contact_sheet(items: list[tuple[str, Path]], out: Path, cols: int = 12, tw: int = 160, th: int = 120) -> None:
    rows = math.ceil(len(items) / cols)
    sheet = Image.new("RGB", (cols * tw, rows * (th + 14)), "white")
    d = ImageDraw.Draw(sheet)
    for i, (name, path) in enumerate(items):
        x, y = (i % cols) * tw, (i // cols) * (th + 14)
        with Image.open(path) as im:
            sheet.paste(im.convert("RGB").resize((tw, th)), (x, y))
        d.text((x + 2, y + th + 1), name[:26], fill="black")
    out.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out, quality=85)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True, help="folder that directly contains the breed folders")
    ap.add_argument("--breeds", default=str(HERE.parents[1] / "frontend" / "src" / "data" / "breeds.json"))
    ap.add_argument("--out", default=str(HERE.parents[1] / "frontend" / "public" / "breeds"))
    ap.add_argument("--hero-out", default=str(HERE.parents[1] / "frontend" / "public" / "images"))
    ap.add_argument("--sheet", default=str(HERE.parent / "artifacts" / "breed_contact_sheet.jpg"))
    ap.add_argument("--sample", type=int, default=80, help="photos examined per breed")
    ap.add_argument("--hero", default="golden-retriever,samoyed,border-collie", help="3 breed slugs for the home page photos")
    ap.add_argument("--pick", action="append", default=[], help="slug=filename to force a specific photo")
    a = ap.parse_args()

    breeds = json.loads(Path(a.breeds).read_text(encoding="utf-8"))
    out, data = Path(a.out), Path(a.data)
    out.mkdir(parents=True, exist_ok=True)
    forced = dict(p.split("=", 1) for p in a.pick)
    manifest, sheet_items, picked = {}, [], {}
    for i, b in enumerate(breeds, 1):
        folder = data / b["classDir"]
        if not folder.is_dir():
            raise SystemExit(f"missing folder for {b['name']}: {folder}")
        if b["slug"] in forced:
            path = folder / forced[b["slug"]]
            with Image.open(path) as im:
                score, size = score_image(ImageOps.exif_transpose(im).convert("RGB")), im.size
        else:
            path, score, size = pick_for_breed(folder, a.sample)
        with Image.open(path) as im:
            card = cover_crop(ImageOps.exif_transpose(im).convert("RGB"), 640, 480)
        dest = out / f"{b['slug']}.jpg"
        card.save(dest, "JPEG", quality=82, optimize=True, progressive=True)
        manifest[b["slug"]] = {"source": f"{b['classDir']}/{path.name}", "score": round(score, 3), "original_size": list(size)}
        sheet_items.append((b["name"], dest))
        picked[b["slug"]] = path
        if i % 20 == 0:
            print(f"{i}/{len(breeds)} breeds done")
    (out / "manifest.json").write_text(json.dumps(manifest, indent=1), encoding="utf-8")
    contact_sheet(sheet_items, Path(a.sheet))

    hero_dir = Path(a.hero_out)
    hero_dir.mkdir(parents=True, exist_ok=True)
    for slug, name in zip(a.hero.split(","), ("hero-dog.jpg", "dog-2.jpg", "dog-3.jpg")):
        b = next((x for x in breeds if x["slug"] == slug), None)
        if b is None:
            print(f"skip hero {slug}: unknown breed slug")
            continue
        folder = data / b["classDir"]
        best = max(candidates(folder, 200, 7), key=lambda p: Image.open(p).size[0] * Image.open(p).size[1])  # largest file
        with Image.open(best) as im:
            im = ImageOps.exif_transpose(im).convert("RGB")
            im.thumbnail((1400, 1400), Image.LANCZOS)
            im.save(hero_dir / name, "JPEG", quality=86, optimize=True, progressive=True)
        print(f"{name}: {b['name']} ({best.name}, {Image.open(best).size[0]}x{Image.open(best).size[1]})")
    print(f"done. Review {a.sheet}; breed photos are in {out}")


if __name__ == "__main__":
    main()
