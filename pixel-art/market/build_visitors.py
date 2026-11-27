"""Market visitors: side view facing right, 4-frame walk, 16x20 canvas.

Frames: contact A, passing (body up 1px), contact B, passing. Arms swing opposite to legs.
Flip with CSS (scaleX(-1)) to walk left. Colours vary per visitor, shapes are shared.
"""
from common import PALETTE as C, PUBLIC, OUT, blit, sprite

# Upper body, facing right. H hat · o bobble · h hair · F skin · E eye · X scarf · C coat · c coat shade
HEAD = [
    "....oo..........",
    "....HHH.........",
    "...HHHHH........",
    "...hFFFFF.......",
    "...hFFEFF.......",
    "....FFFF........",
    "...XXXXX........",
]
BODY = [
    "..XCCCCC........",
    "...CCCCC........",
    "...CCCCC........",
    "...CCCCC........",
    "...CCCCC........",
]
# Arm column per frame (x position of the swinging arm, drawn in coat shade).
ARM_X = [7, 5, 3, 5]
# Legs per frame (3 rows). T near leg, t far leg, B boots.
LEGS = [
    ["....TtT.........", "...T...t........", "..BB...BB......."],   # contact A: near leg forward
    ["....TT..........", "....Tt..........", "....BB.........."],   # passing
    ["....tTT.........", "...t...T........", "..BB...BB......."],   # contact B
    ["....TT..........", "....tT..........", "....BB.........."],   # passing
]
BOB = [0, -1, 0, -1]

# Father Christmas on his rounds: same walk, his own head and coat.
# X is the white fur (hat trim, beard, hem), Z his belt and Y the buckle.
SANTA_HEAD = [
    "..o.HH..........",
    "...HHHHH........",
    "..XXXXXX........",
    "...hFFFFF.......",
    "...hFFEFF.......",
    "...XXXXXX.......",
    "....XXXX........",
]
SANTA_BODY = [
    "...CCCCC........",
    "...CCCCC........",
    "...ZZZYZ........",
    "...CCCCC........",
    "...XXXXX........",
]

VISITORS = {
    # coat, coat shade, hat, scarf, skin, hair
    "visitor-a": ("wine-500", "wine-700", "night-600", "gold-500", "wood-300", "wood-900"),
    "visitor-b": ("fir-500", "fir-800", "gold-500", "snow-200", "wood-500", "night-950"),
    "visitor-c": ("night-600", "night-800", "wine-500", "gold-200", "wood-700", "night-950"),
    "santa-walk": ("wine-500", "wine-700", "wine-500", "snow-50", "wood-300", "snow-200"),
}
# Per-sprite overrides: head and body maps, trouser colours (near, far leg).
SHAPES = {
    "santa-walk": {"head": SANTA_HEAD, "body": SANTA_BODY, "legs": ("wine-700", "night-950")},
}


def draw_frame(s, i, colours, shape=None):
    coat, shade, hat, scarf, skin, hair = colours
    shape = shape or {}
    head, body = shape.get("head", HEAD), shape.get("body", BODY)
    near, far = shape.get("legs", ("night-800", "night-950"))
    lg = {
        "H": C[hat], "o": C["snow-50"], "h": C[hair], "F": C[skin], "E": C["night-950"],
        "X": C[scarf], "C": C[coat], "c": C[shade],
        "T": C[near], "t": C[far], "B": C["wood-900"],
        "Z": C["night-950"], "Y": C["gold-500"],
    }
    top = 2 + BOB[i]  # leave room for the outline
    blit(s, head, lg, oy=top)
    blit(s, body, lg, oy=top + len(head))
    # swinging arm: two pixels of coat shade
    ax = ARM_X[i]
    for dy in (1, 2, 3):
        s.px(ax, top + len(HEAD) + dy, C[shade])
    s.px(ax, top + len(HEAD) + 4, C[skin])  # mitten-less hand
    legs_top = 2 + len(HEAD) + len(BODY)
    if BOB[i] < 0:  # passing: legs stretch one row higher to meet the raised body
        blit(s, [LEGS[i][0]], lg, oy=legs_top - 1)
    blit(s, LEGS[i], lg, oy=legs_top)
    s.outline(C["night-950"], where="outside")


def build():
    review = sprite(16 * 4, 20 * len(VISITORS))
    for v, (name, colours) in enumerate(VISITORS.items()):
        s = sprite(16, 20)
        for i in range(4):
            if i:
                s.add_frame(copy=False)
            s.frame(i + 1)
            draw_frame(s, i, colours, SHAPES.get(name))
        s.set_duration(150)
        s.tag("walk", 1, 4)
        s.save_spritesheet(PUBLIC / f"{name}.png", layout="horizontal", json_path=None)
        s.save_gif(OUT / f"{name}.gif", scale=6, bg="#f4f7fb")
        for i in range(4):
            s.frame(i + 1)
            # copy into the review grid
            for y in range(20):
                for x in range(16):
                    px = s.get(x, y)
                    if px and px[3]:
                        review.px(i * 16 + x, v * 20 + y, px)
    review.preview(OUT / "visitors-review.png", scale=8, bg="#f4f7fb", labels=False)
    review.save_silhouette(OUT / "visitors-silhouette.png", scale=8)
    print("ok")


if __name__ == "__main__":
    build()
