"""Writes a small procedural Gaussian splat (.splat format) for testing the capture
viewer before any real capture exists. Not game content: a made-up little glade.

Run: python scripts/make-test-splat.py   -> public/world/captures-dev/test.splat
"""
import math, random, struct
from pathlib import Path

random.seed(7)
out = Path(__file__).resolve().parent.parent / "public" / "world" / "captures-dev"
out.mkdir(parents=True, exist_ok=True)
rows = []

def splat(x, y, z, s, rgb, a=230, sy=None):
    sy = s if sy is None else sy
    r, g, b = (max(0, min(255, int(c))) for c in rgb)
    rows.append(struct.pack("<3f3f4B4B", x, y, z, s, sy, s, r, g, b, a, 255, 128, 128, 128))

# ground: a disc of mossy grass and a dirt path
for _ in range(38000):
    rr = 14 * math.sqrt(random.random()); t = random.random() * 2 * math.pi
    x, z = rr * math.cos(t), rr * math.sin(t)
    path = abs(x - math.sin(z * 0.25) * 1.5) < 1.1
    base = (120, 96, 64) if path else (52 + random.random() * 30, 78 + random.random() * 40, 38)
    splat(x, random.random() * 0.05, z, 0.09 + random.random() * 0.06, base, sy=0.02)
# trees: trunks and blobby canopies
for _ in range(16):
    tx, tz = random.uniform(-12, 12), random.uniform(-12, 12)
    if abs(tx - math.sin(tz * 0.25) * 1.5) < 2.5: continue
    h = random.uniform(3, 5)
    for _ in range(300):
        splat(tx + random.gauss(0, 0.12), random.random() * h, tz + random.gauss(0, 0.12), 0.08, (70, 50, 35))
    for _ in range(1500):
        u = random.gauss(0, 1); v = random.gauss(0, 1); w = random.gauss(0, 1); n = math.sqrt(u*u+v*v+w*w) or 1
        rad = random.uniform(0.6, 1.6)
        g = 70 + random.random() * 60
        splat(tx + u / n * rad, h + 0.8 + v / n * rad * 0.8, tz + w / n * rad, 0.14, (40, g, 35), a=200)
# a warm lantern glow near the path
for _ in range(1200):
    splat(random.gauss(1.5, 0.15), random.gauss(1.4, 0.15), random.gauss(-3, 0.15), 0.05, (255, 190, 90), a=180)

(out / "test.splat").write_bytes(b"".join(rows))
print(len(rows), "splats,", (out / "test.splat").stat().st_size // 1024, "KB")
