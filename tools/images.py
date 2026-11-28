"""Make the WebP sizes the site shows (img/400, img/800, img/1200) from each photo in img/.
Run after adding a photo:  python3 tools/images.py
Needs Pillow (pip install pillow). Existing sizes are kept unless the photo is newer."""
import glob, os
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), "..", "locationati", "img")
for src in sorted(glob.glob(os.path.join(ROOT, "*.jpg"))):
    name = os.path.splitext(os.path.basename(src))[0]
    im = None
    for w in (400, 800, 1200):
        out = os.path.join(ROOT, str(w), name + ".webp")
        if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(src):
            continue
        im = im or Image.open(src).convert("RGB")
        os.makedirs(os.path.dirname(out), exist_ok=True)
        r = im if im.width <= w else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        r.save(out, "WEBP", quality=70 if w == 400 else 74, method=6)
        print("made", os.path.relpath(out, ROOT))
