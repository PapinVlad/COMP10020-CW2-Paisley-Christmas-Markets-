"""Map tiles and stalls, 16x16 art pixels each (fir: 16x24, it overhangs the tile above).

Light comes from the top left. Sprites (huts, fir, sign) have a midnight outline;
ground tiles have none, so they join seamlessly.
"""
from common import PALETTE, PUBLIC, OUT, blit, check_rows, sprite

# ---------- ground tiles ----------

SNOW_A = [
    "SSSSSSSSSSSSSSSS",
    "SSSSSSSSSSSSSSSS",
    "SSSSSssSSSSSSSSS",
    "SSSSSSSSSSSSSSSS",
    "SSSSSSSSSSSSSSSS",
    "SSSSSSSSSSSSssSS",
    "SSSSSSSSSSSSSsSS",
    "SSSSSSSSSSSSSSSS",
    "SSSSSSSSSSSSSSSS",
    "SSSsssSSSSSSSSSS",
    "SSSSSSSSSSSSSSSS",
    "SSSSSSSSSSSSSSSS",
    "SSSSSSSSSssSSSSS",
    "SSSSSSSSSSsSSSSS",
    "SSSSSSSSSSSSSSSS",
    "SSSSSSSSSSSSSSSS",
]
SNOW_B = [
    "SSSSSSSSSSSSSSSS",
    "SSSSSSSSSSsSSSSS",
    "SSSSSSSSSsssSSSS",
    "SSSSSSSSSSSSSSSS",
    "SSSSSSSSSSSSSSSS",
    "SSssSSSSSSSSSSSS",
    "SSSSSSSSSSSSSSSS",
    "SSSSSSSSSSSSSSSS",
    "SSSSSSSSSSSSSSSS",
    "SSSSSSSSSSSsSSSS",
    "SSSSSSSSSSssSSSS",
    "SSSSSSSSSSSSSSSS",
    "SSSSSsSSSSSSSSSS",
    "SSSSSssSSSSSSSSS",
    "SSSSSSSSSSSSSSSS",
    "SSSSSSSSSSSSSSSS",
]
# Cobbles in a running bond: stone (f), lit top-left edge (S), shaded bottom edge (n),
# packed snow in the joints (s). Seamless when tiled.
def make_path():
    """Paving stones 7x3 in a running bond, period 8 so the 16px tile is seamless.
    Lit top edge (S), stone (s), frost joints (f)."""
    rows = []
    for block in range(4):
        off = 0 if block % 2 == 0 else 4
        for line in range(4):
            row = ""
            for x in range(16):
                p = (x - off) % 8
                if line == 3 or p == 0:
                    row += "f"
                elif line == 0:
                    row += "s" if p in (1, 7) else "S"   # rounded corners
                elif line == 2:
                    row += "s"
                else:
                    row += "S" if p == 1 else "s"
            rows.append(row)
    return rows


PATH = make_path()
# The same paving running north-south: the horizontal tile transposed.
PATH_V = ["".join(PATH[y][x] for y in range(16)) for x in range(16)]

# ---------- fir tree (16x24) ----------
FIR = [
    "................",
    ".......KK.......",
    "......KSSK......",
    "......KFEK......",
    ".....KSSFEK.....",
    ".....KFFEEK.....",
    "....KSSSFEEK....",
    "....KFFFEEEK....",
    "...KFFFEEEEEK...",
    "....KKSSFEKK....",
    "....KSSFFEEK....",
    "...KFFFFEEEEK...",
    "..KFFFEEEEEEEK..",
    "..KKKSSSFFEKKK..",
    "...KSSSFFEEEEK..",
    "..KFFFFEEEEEEEK.",
    ".KFFFEEEEEEEEEEK",
    ".KKKKKKKKKKKKKKK",
    "......KWDK......",
    "......KWDK......",
    "....ssKWDKss....",
    "...ssssssssss...",
    "................",
    "................",
]

# ---------- huts ----------
# R/r = canopy colour and its shade per category; 1/2 = two rows of goods on the counter.
# 5-8 = the four string-light bulbs under the canopy: red, gold, green, white.
HUT = [
    "................",
    "..KKKKKKKKKKKK..",
    ".KSSSSSSSSSSSSK.",
    ".K############K.",
    "K##############K",
    "K%%%%%%%%%%%%%%K",
    "KKKKKKKKKKKKKKKK",
    ".KD5DD6DD7DD8DK.",
    ".KWNNNNNNNNNNWK.",
    ".KWN11111111NWK.",
    ".KWN22222222NWK.",
    ".KLLLLLLLLLLLLK.",
    ".KWDWWDWWDWWDWK.",
    ".KWDWWDWWDWWDWK.",
    ".KKKKKKKKKKKKKK.",
    "..ssssssssssss..",
]
GOODS = {
    # mulled-wine mugs: snow rims over red mugs
    "drinks": ("SSNSSNSS", "rrNrrNrr"),
    # pretzels and sausages
    "food": ("NLLNNLLN", "LPPLLPPL"),
    # gold stars over wooden toys
    "crafts": ("NGNNGNNG", "PPPNLLLN"),
    # wrapped presents with gold ribbon
    "gifts": ("FGFNRGRN", "FGFNRGRN"),
}
ROOF = {
    "drinks": ("wine-500", "wine-700"),
    "food": ("wood-500", "wood-700"),
    "crafts": ("fir-500", "fir-800"),
    "gifts": ("night-600", "night-800"),
}

# String-light bulbs, lit and dim: the same pairs as the header garland
# (components/garland.tsx, GARLAND_BULBS), so the map and the header match.
BULBS = {
    "5": ("wine-500", "wine-700"),   # red
    "6": ("gold-200", "gold-500"),   # gold
    "7": ("fir-500", "fir-800"),     # green
    "8": ("snow-50", "frost-400"),   # white
}


def bulb_legend(frame):
    """Frame 0 lights bulbs 1 and 3 and dims 2 and 4; frame 1 swaps them, so they twinkle."""
    lg = {}
    for i, (key, (on, off)) in enumerate(BULBS.items()):
        lit = (i + frame) % 2 == 0
        lg[key] = PALETTE[on if lit else off]
    return lg


# ---------- free plot ----------
# Pegs and a frost rope mark the plot; a wooden sign with a plus invites a trader.
FREE = [
    "................",
    ".WWff.fff.fff.WW",
    ".WW...........WW",
    ".f.............f",
    ".f...KKKKKK....f",
    "....KLLLLLLK....",
    ".f..KLLKKLLK...f",
    ".f..KLKKKKLK...f",
    "....KLLKKLLK....",
    ".f..KLLLLLLK...f",
    ".f...KKKKKK....f",
    ".......KWK......",
    ".f.....KWK.....f",
    ".f...ssKWKss...f",
    ".WW...........WW",
    ".WWff.fff.fff.WW",
]


def stripes(rows):
    """Canopy stripes two pixels wide, aligned to absolute columns so they hang straight."""
    out = []
    for r in rows:
        chars = list(r)
        for x, ch in enumerate(chars):
            on = ((x - 1) // 2) % 2 == 0
            if ch == "#":
                chars[x] = "R" if on else "S"
            elif ch == "%":
                chars[x] = "r" if on else "s"
        out.append("".join(chars))
    return out


HUT = stripes(HUT)


def build():
    for name, rows, w in [("snow_a", SNOW_A, 16), ("snow_b", SNOW_B, 16), ("path", PATH, 16),
                          ("fir", FIR, 16), ("hut", HUT, 16), ("free", FREE, 16)]:
        check_rows(name, rows, w)

    from common import PALETTE as C

    # Ground tiles in one 1x sheet: snow_a, snow_b, path.
    # Ground tiles in one 1x sheet: snow_a, snow_b, path (east-west), path (north-south).
    ground = sprite(64, 16)
    blit(ground, SNOW_A, ox=0)
    blit(ground, SNOW_B, ox=16)
    blit(ground, PATH, ox=32)
    blit(ground, PATH_V, ox=48)
    ground.save_png(PUBLIC / "ground.png")

    fir = sprite(16, 24)
    blit(fir, FIR)
    fir.save_png(PUBLIC / "fir.png")

    free = sprite(16, 16)
    blit(free, FREE)
    free.save_png(PUBLIC / "free-plot.png")

    # Huts: one 32x16 sheet per category, two frames (string lights twinkle).
    huts = {}
    for cat, (top, bottom) in GOODS.items():
        roof, shade = ROOF[cat]
        s = sprite(32, 16)
        for frame in range(2):
            rows = []
            for r in HUT:
                r = r.replace("11111111", top).replace("22222222", bottom)
                rows.append(r)
            # neighbouring bulbs swap between lit and dim each frame, so the lights twinkle
            blit(s, rows, {"R": C[roof], "r": C[shade], **bulb_legend(frame)}, ox=frame * 16)
        s.save_png(PUBLIC / f"hut-{cat}.png")
        huts[cat] = s

    # Review sheet: everything at x6 on a snow ground.
    review = sprite(16 * 9, 24)
    for i in range(9):
        blit(review, SNOW_A if i % 2 else SNOW_B, ox=i * 16, oy=8)
    for i, cat in enumerate(GOODS):
        rows = [r.replace("11111111", GOODS[cat][0]).replace("22222222", GOODS[cat][1]) for r in HUT]
        roof, shade = ROOF[cat]
        blit(review, rows, {"R": C[roof], "r": C[shade], **bulb_legend(0)}, ox=i * 16, oy=8)
    blit(review, FREE, ox=4 * 16, oy=8)
    blit(review, FIR, ox=5 * 16, oy=0)
    blit(review, PATH, ox=6 * 16, oy=8)
    blit(review, PATH, ox=7 * 16, oy=8)
    review.preview(OUT / "map-review.png", scale=6, bg="#f4f7fb", labels=False)
    review.save_silhouette(OUT / "map-silhouette.png", scale=6)

    # Seam check: 2x2 of each ground tile.
    seams = sprite(96, 32)
    for gx, rows in enumerate([SNOW_A, SNOW_B, PATH]):
        for dx in (0, 16):
            for dy in (0, 16):
                blit(seams, rows, ox=gx * 32 + dx, oy=dy)
    seams.preview(OUT / "ground-seams.png", scale=6, labels=False)
    print("ok")


if __name__ == "__main__":
    build()
