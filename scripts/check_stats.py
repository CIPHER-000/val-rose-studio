# -*- coding: utf-8 -*-
"""Report whether the prerendered page used live TikTok numbers or the fallback."""
import io, re, sys

sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8", errors="replace")
html = open(".next/server/app/index.html", encoding="utf-8", errors="replace").read()

m = re.search(r'data-stats="([^"]+)"', html)
print("data-stats marker:", m.group(1) if m else "NOT FOUND")
print("shows 1.8K:", "1.8K" in html)
print("shows 19.9K:", "19.9K" in html)
print("shows stale 1.2K:", "1.2K" in html)
print("shows 5 FILMS:", "5 films" in html.lower())
