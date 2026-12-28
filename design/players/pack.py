"""Steps 2 and 4. Turns the pictures in out/ into the small files the app uses. Needs Pillow."""
import json, os
from PIL import Image

APP = "../../ghar-fm/assets/players/"
IDS = "pink hotline sports long slant clear round big orange dial recorder".split()

def save(im, name, quality=84):
    im.save(APP + name + ".webp", quality=quality, alpha_quality=95, method=6)

for i in IDS:
    for part in ("body", "lid"):
        # The pink player has no drawing: its two pictures were taken from the first version of the app.
        f = f"pink-{part}.png" if i == "pink" else f"out/{i}-{part}.png"
        if os.path.exists(f):
            save(Image.open(f).convert("RGBA"), f"{i}-{part}")
if os.path.exists("out/long-glass.png"):
    save(Image.open("out/long-glass.png").convert("RGBA"), "long-glass", 88)
if os.path.exists("out/rects.json"):
    for i, box in json.load(open("out/rects.json")).items():
        x, y, w, h = [v * 3 for v in box]
        im = Image.open(f"out/{i}-thumb.png").convert("RGBA").crop((round(x), round(y), round(x + w), round(y + h)))
        save(im.resize((352, 412), Image.LANCZOS), f"{i}-thumb", 86)
