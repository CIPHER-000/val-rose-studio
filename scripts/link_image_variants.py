#!/usr/bin/env python3
"""Rewrite every srcSet in lib/gallery.ts to the new responsive width ladder."""
import json
import re
from pathlib import Path

BASE = Path(__file__).resolve().parent.parent
rep = json.loads((BASE / "image-variants-report.json").read_text(encoding="utf-8"))
widths = {(Path(r["source"]).parent.name if False else None): None}
# map by (folder, stem)
lookup = {}
for r in rep:
    stem = r["stem"]
    # assets live at public/assets/<folder>/<stem>-<w>.webp
    # find the folder from the generated files
    folder = None
    for f in (BASE / "public" / "assets").iterdir():
        if f.is_dir() and (f / f"{stem}-{r['widths'][-1]}.webp").exists():
            folder = f.name
            break
    if folder is None:
        print("folder not found for", stem)
        continue
    lookup[(folder, stem)] = r["widths"]

g = BASE / "lib" / "gallery.ts"
text = g.read_text(encoding="utf-8")

pat = re.compile(r'"(/[^"]+\.webp \d+w(?:, /[^"]+\.webp \d+w)*)"')
count = 0


def repl(m):
    global count
    s = m.group(1)
    entries = s.split(", ")
    first_path = entries[0].split(" ")[0]
    folder = first_path.rsplit("/", 2)[-2]
    stem = re.sub(r"-\d+\.webp$", "", first_path.rsplit("/", 1)[-1])
    ws = lookup.get((folder, stem))
    if not ws:
        print("no ladder for", folder, stem)
        return m.group(0)
    count += 1
    return '"' + ", ".join(f"/assets/{folder}/{stem}-{w}.webp {w}w" for w in sorted(ws)) + '"'


new = pat.sub(repl, text)
g.write_text(new, encoding="utf-8")
print("srcsets rewritten:", count)
