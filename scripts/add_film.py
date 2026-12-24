# -*- coding: utf-8 -*-
"""Add the new TikTok film to the Motion section as the FIRST item."""
import io, os, shutil, sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
BASE = r"C:\Users\USER\Documents\VALENTINA'S CONTENT\val-rose-studio"

VIDEO_ID = "7711807847352388872"
KEY = f"beauty-{VIDEO_ID}"
TITLE = "Clear Skin \u2014 Three-Step Oily Routine"
CATEGORY = "skincare"

# 1. publish the file next to the other skincare clips
src = os.path.join(BASE, "raw-assets", f"{KEY}.mp4")
dst = os.path.join(BASE, "public", "assets", CATEGORY, f"{KEY}.mp4")
os.makedirs(os.path.dirname(dst), exist_ok=True)
shutil.copyfile(src, dst)
print("copied:", dst, os.path.getsize(dst), "bytes")

# 2. record it in the asset pipeline so a rebuild keeps it
p = os.path.join(BASE, "scripts", "prepare_assets.py")
t = open(p, encoding="utf-8").read()
anchor = 'VIDEOS = {\n'
if KEY not in t:
    entry = f'VIDEOS = {{\n    "{KEY}": ("{VIDEO_ID}", "{TITLE}", "{CATEGORY}"),\n'
    t = t.replace(anchor, entry, 1)
    open(p, "w", encoding="utf-8").write(t)
    print("added to VIDEOS in prepare_assets.py")
else:
    print("already listed in prepare_assets.py")

# 3. prepend the film in the gallery data
g = os.path.join(BASE, "lib", "gallery.ts")
gt = open(g, encoding="utf-8").read()
if KEY in gt:
    print("already present in gallery.ts")
else:
    new_item = (
        'export const films: Film[] = [\n'
        '  {\n'
        f'    "id": "{KEY}",\n'
        f'    "title": "{TITLE}",\n'
        f'    "category": "{CATEGORY}",\n'
        f'    "postUrl": "https://www.tiktok.com/@valrose.studio0/video/{VIDEO_ID}",\n'
        f'    "src": "/assets/{CATEGORY}/{KEY}.mp4"\n'
        '  },\n'
    )
    gt = gt.replace('export const films: Film[] = [\n', new_item, 1)
    open(g, "w", encoding="utf-8").write(gt)
    print("prepended to films array")

# 4. show the new order
gt = open(g, encoding="utf-8").read()
i = gt.find("export const films")
block = gt[i:i + 2600]
import re
print("\nfilm order now:")
for m in re.finditer(r'"title": "([^"]+)"', block):
    print("  -", m.group(1))
