#!/usr/bin/env python3
"""
Rebuild responsive image variants with a wider width ladder and AVIF.

For every portfolio still (and the hero/about portraits) this emits:
  * WebP q82 at every ladder width + the native width
  * AVIF q58 at the same widths
Either from the original in raw-assets/ (preferred, no generational loss)
or from the current largest WebP when no raw original exists.

The site picks from these with <source type=image/avif> + <img srcset>
so browsers get a modern, small file and everything else falls back to WebP.
Nothing is upscaled: every width stays at or below the native width.
"""
from __future__ import annotations

import json
import os
import re
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from PIL import Image

BASE = Path(__file__).resolve().parent.parent
PUB = BASE / "public" / "assets"
RAW = BASE / "raw-assets"

WEBP_Q = 82
AVIF_Q = 58
LADDER = (480, 768, 900, 1200)
RAW_EXT = (".jpg", ".jpeg", ".png", ".webp")


def find_source(folder: str, slug: str, idx: str) -> Path | None:
    rd = RAW / folder
    for ext in RAW_EXT:
        for cand in (rd / f"{slug}-{idx}{ext}", rd / f"{slug}-{idx.zfill(2) if idx.isdigit() else idx}{ext}"):
            if cand.exists():
                return cand
    # fall back to the biggest generated variant
    best = None
    for f in (PUB / folder).glob(f"{slug}-{idx}-*.webp"):
        w = int(f.stem.rsplit("-", 1)[-1])
        if best is None or w > best[0]:
            best = (w, f)
    return best[1] if best else None


def ladder_for(native: int) -> list[int]:
    ws = {w for w in LADDER if w <= native * 0.85}
    ws.add(native)
    return sorted(ws)


def job(args):
    src_path, out_dir, stem, native, widths = args
    im = Image.open(src_path).convert("RGB")
    out_dir = Path(out_dir)
    made = []
    for w in widths:
        h = round(im.height * (w / im.width))
        r = im if w == native and im.width == native else im.resize((w, h), Image.LANCZOS)
        wp = out_dir / f"{stem}-{w}.webp"
        r.save(wp, "WEBP", quality=WEBP_Q, method=6)
        ap = out_dir / f"{stem}-{w}.avif"
        try:
            r.save(ap, "AVIF", quality=AVIF_Q)
        except Exception as e:  # pragma: no cover
            return {"stem": stem, "width": w, "avif_error": str(e)}
        made.append({"w": w, "webp_kb": round(wp.stat().st_size / 1024, 1), "avif_kb": round(ap.stat().st_size / 1024, 1)})
    im2 = Image.open(src_path).convert("RGB")
    return {"stem": stem, "native": native, "widths": [m["w"] for m in made], "variants": made,
            "source": str(Path(src_path).relative_to(BASE))}


def main():
    jobs = []
    for folder in ("fashion", "beauty", "haircare", "lifestyle"):
        d = PUB / folder
        if not d.is_dir():
            continue
        groups: dict[tuple[str, str], list[int]] = {}
        for f in d.glob("*.webp"):
            m = re.match(r"(.+)-(\d+)-(\d+)\.webp$", f.name)
            if not m:
                continue
            groups.setdefault((m.group(1), m.group(2)), []).append(int(m.group(3)))
        for (slug, idx), ws in sorted(groups.items()):
            src = find_source(folder, slug, idx)
            if src is None:
                print("NO SOURCE", folder, slug, idx)
                continue
            native = max(ws)
            widths = ladder_for(native)
            jobs.append((str(src), str(d), f"{slug}-{idx}", native, widths))

    # hero portrait (raw-assets/hero/hero-source.png; native 1254)
    hero_src = RAW / "hero" / "hero-source.png"
    if hero_src.exists():
        native = Image.open(hero_src).width
        widths = sorted({480, 900, 1200} | {native})
        jobs.append((str(hero_src), str(PUB / "hero"), "hero", native, widths))

    # about portrait (no raw original: use the current 900px WebP as source)
    about = PUB / "about" / "about-me-900.webp"
    if about.exists():
        widths = [480, 700, 900]
        jobs.append((str(about), str(PUB / "about"), "about-me", 900, widths))

    report = []
    with ProcessPoolExecutor(max_workers=6) as ex:
        for res in ex.map(job, jobs):
            report.append(res)

    (BASE / "image-variants-report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    n_avif = sum(len([v for v in r.get("variants", [])]) for r in report)
    print("groups:", len(report), "variant files (webp+avif):", n_avif * 2)
    for r in report:
        if r.get("avif_error"):
            print("AVIF ERROR", r["stem"], r["width"], r["avif_error"])
    total_w = sum(v["webp_kb"] for r in report for v in r.get("variants", []))
    total_a = sum(v["avif_kb"] for r in report for v in r.get("variants", []))
    print(f"all webp variants: {total_w/1024:.1f} MB | all avif variants: {total_a/1024:.1f} MB")


if __name__ == "__main__":
    main()

