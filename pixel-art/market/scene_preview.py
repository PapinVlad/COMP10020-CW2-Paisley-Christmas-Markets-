"""Review only: a small market scene from the shipped 1x sprites, to judge them together."""
from PIL import Image
from common import PUBLIC, OUT

T = 16
cols, rows = 12, 7
img = Image.new("RGBA", (cols * T, rows * T + 8), (0, 0, 0, 0))
ground = Image.open(PUBLIC / "ground.png")
snow_a, snow_b, path, path_v = (ground.crop((i * T, 0, i * T + T, T)) for i in range(4))
for y in range(rows):
    for x in range(cols):
        tile = path if y == 3 else path_v if x == 5 else (snow_a if (x * 7 + y * 3) % 5 else snow_b)
        img.alpha_composite(tile, (x * T, y * T + 8))
def hut(cat, frame=0):
    return Image.open(PUBLIC / f"hut-{cat}.png").crop((frame * T, 0, frame * T + T, T))
placements = [("drinks", 1, 2), ("food", 2, 2), ("crafts", 3, 2), ("gifts", 7, 2), ("drinks", 8, 2),
              ("crafts", 1, 4), ("food", 3, 4), ("gifts", 8, 4), ("food", 9, 4)]
for cat, x, y in placements:
    img.alpha_composite(hut(cat), (x * T, y * T + 8))
free = Image.open(PUBLIC / "free-plot.png")
for x, y in [(2, 4), (7, 4), (9, 2)]:
    img.alpha_composite(free, (x * T, y * T + 8))
fir = Image.open(PUBLIC / "fir.png")
for x, y in [(0, 0), (11, 1), (4, 5), (10, 5), (6, 0)]:
    img.alpha_composite(fir, (x * T, y * T + 8 - 8))
for name, x, y, f in [("visitor-a", 2, 3, 0), ("visitor-b", 6, 3, 1), ("visitor-c", 9, 3, 2), ("visitor-a", 5, 5, 3)]:
    v = Image.open(PUBLIC / f"{name}.png").crop((f * 16, 0, f * 16 + 16, 20))
    img.alpha_composite(v, (x * T, y * T + 8 - 6))
img.resize((img.width * 4, img.height * 4), Image.NEAREST).save(OUT / "scene-review.png")
print("scene ok")
