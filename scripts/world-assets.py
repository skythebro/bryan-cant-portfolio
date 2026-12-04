"""Builds the small textures the 3D world uses from the screenshots in public/.

- public/world/frames/<name>.jpg : 1280px wide copies for the framed shots in rooms
- public/world/peek/<exhibit>.jpg : 512x768 portrait crops shown through each cut

Run: python scripts/world-assets.py   (needs Pillow)
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent / "public"
FRAMES = ROOT / "world" / "frames"
PEEK = ROOT / "world" / "peek"
FRAMES.mkdir(parents=True, exist_ok=True)
PEEK.mkdir(parents=True, exist_ok=True)

for src in list((ROOT / "foa").glob("*.jpg")) + list((ROOT / "shots").glob("*.jpg")):
    im = Image.open(src).convert("RGB")
    if im.width > 1280:
        im = im.resize((1280, round(im.height * 1280 / im.width)), Image.LANCZOS)
    im.save(FRAMES / src.name, quality=78, optimize=True, progressive=True)

# exhibit id -> (screenshot, horizontal focus 0..1)
peeks = {
    "tainted-grail": ("foa/atlas-265-overworld-minimap.jpg", 0.42),
    "nestmates": ("shots/nestmates-crew.jpg", 0.45),
    "nms-rs": ("shots/nmsrs-ingame-settings.jpg", 0.35),
    "restored-land": ("shots/restoredland-coop.jpg", 0.5),
    "icarus": ("shots/takehome-delivery-pod.jpg", 0.5),
}
for exhibit, (rel, focus) in peeks.items():
    im = Image.open(ROOT / rel).convert("RGB")
    # Wide crop for the wide Tainted Grail cut, portrait for the rest.
    aspect = 1.0 if exhibit == "tainted-grail" else 512 / 768
    w = round(im.height * aspect)
    left = max(0, min(im.width - w, round(im.width * focus - w / 2)))
    im = im.crop((left, 0, left + w, im.height))
    size = (768, 768) if exhibit == "tainted-grail" else (512, 768)
    im.resize(size, Image.LANCZOS).save(PEEK / f"{exhibit}.jpg", quality=72, optimize=True, progressive=True)

print("frames:", sum(f.stat().st_size for f in FRAMES.glob("*.jpg")) // 1024, "KB")
print("peeks:", sum(f.stat().st_size for f in PEEK.glob("*.jpg")) // 1024, "KB")
