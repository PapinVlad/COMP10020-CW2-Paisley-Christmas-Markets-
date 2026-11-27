"""Hero Santa (Father Christmas), 64x64, front view, waving with his right hand.

Frame 1 is the static pose (used under prefers-reduced-motion).
Frames 2-5 are the wave: the forearm rocks around the elbow.
Light from the top left: shade sits on the right and under forms.
"""
from common import PALETTE as C, PUBLIC, OUT, sprite

RED, RED_D = C["wine-500"], C["wine-700"]
FUR, FUR_D, FUR_DD = C["snow-50"], C["snow-200"], C["frost-400"]
SKIN, SKIN_D = C["wood-300"], C["wood-500"]
INK = C["night-950"]
MITT, MITT_L = C["night-800"], C["night-600"]
GOLD, GOLD_L = C["gold-500"], C["gold-200"]
BOOT, BOOT_L = C["night-950"], C["night-600"]


def body(s):
    # boots
    s.rect(19, 57, 29, 60, BOOT)
    s.rect(34, 57, 44, 60, BOOT)
    s.rect(20, 57, 23, 57, BOOT_L)
    s.rect(35, 57, 38, 57, BOOT_L)
    # trousers
    s.rect(22, 52, 28, 56, RED_D)
    s.rect(35, 52, 41, 56, RED_D)
    # coat: a rounded body, wider at the hem
    s.ellipse(15, 27, 48, 55, RED)
    s.rect(15, 44, 48, 54, RED)
    # shade on the right side and the lower curve
    s.ellipse(33, 29, 48, 56, RED_D, only=RED)
    s.ellipse(15, 27, 44, 54, RED, only=RED_D)   # restack lit part, shade stays as a crescent on the right
    # hem fur
    s.rect(14, 51, 49, 55, FUR)
    s.rect(14, 54, 49, 55, FUR_D)
    s.rect(44, 51, 49, 55, FUR_D)
    # front fur strip
    s.rect(30, 34, 33, 51, FUR)
    s.rect(33, 34, 33, 51, FUR_D)
    # belt and buckle
    s.rect(15, 43, 48, 46, INK)
    s.rect(27, 42, 36, 47, GOLD)
    s.rect(29, 44, 34, 45, INK)
    s.rect(27, 42, 30, 42, GOLD_L)


def left_arm(s):
    """His left arm (viewer's right) hangs at his side, mitten at the hip."""
    s.rect(45, 31, 50, 44, RED_D)
    s.rect(45, 31, 47, 40, RED)
    s.rect(45, 44, 50, 46, FUR)
    s.rect(45, 47, 50, 51, MITT)
    s.rect(45, 47, 46, 48, MITT_L)


def right_arm(s, hand):
    """His right arm (viewer's left): shoulder → elbow fixed, forearm to `hand`."""
    shoulder, elbow = (18, 32), (11, 30)
    # upper arm, 5px thick
    s.polygon([(19, 29), (14, 27), (8, 30), (12, 35), (19, 35)], RED)
    s.polygon([(8, 31), (12, 35), (16, 35)], RED_D)
    # forearm: a 5px-wide band from elbow to wrist
    hx, hy = hand
    ex, ey = elbow
    s.polygon([(ex - 3, ey + 1), (ex + 2, ey + 1), (hx + 2, hy + 4), (hx - 3, hy + 4)], RED)
    s.polygon([(ex + 1, ey + 1), (ex + 2, ey + 1), (hx + 2, hy + 4), (hx + 1, hy + 4)], RED_D)
    # fur cuff and mitten (open hand, thumb out)
    s.rect(hx - 3, hy + 2, hx + 2, hy + 4, FUR)
    s.rect(hx - 3, hy - 4, hx + 2, hy + 1, MITT)
    s.rect(hx + 3, hy - 2, hx + 3, hy, MITT)        # thumb
    s.rect(hx - 3, hy - 4, hx - 2, hy - 3, MITT_L)  # lit knuckles


def head(s):
    # face, with a narrow shade on the right edge only
    s.ellipse(23, 13, 40, 28, SKIN)
    s.rect(38, 16, 40, 22, SKIN_D, only=SKIN)
    # beard: a full cloud over the chest, shaded bottom-right
    s.ellipse(19, 21, 44, 41, FUR)
    s.ellipse(31, 24, 44, 41, FUR_D, only=FUR)
    s.ellipse(19, 21, 41, 38, FUR, only=FUR_D)
    s.ellipse(29, 35, 41, 41, FUR_DD, only=FUR_D)
    s.ellipse(19, 21, 39, 39, FUR, only=FUR_DD)
    # face window above the beard
    s.rect(25, 16, 38, 21, SKIN)
    s.rect(38, 16, 38, 21, SKIN_D)
    # eyes and rosy cheeks
    s.rect(27, 18, 28, 19, INK)
    s.rect(34, 18, 35, 19, INK)
    s.rect(25, 20, 26, 21, RED)
    s.rect(37, 20, 38, 21, RED)
    # rosy button nose with a highlight
    s.rect(30, 19, 33, 21, RED)
    s.rect(30, 19, 31, 19, C["gold-200"])
    s.rect(33, 21, 33, 21, RED_D)
    # moustache: two swooping wings, shaded underneath, frosted tips
    s.rect(26, 22, 37, 22, FUR)
    s.rect(24, 23, 30, 23, FUR)
    s.rect(33, 23, 39, 23, FUR)
    s.rect(24, 24, 29, 24, FUR_DD)
    s.rect(34, 24, 39, 24, FUR_DD)
    s.rect(23, 24, 23, 24, FUR_DD)
    s.rect(40, 24, 40, 24, FUR_DD)
    # smile tucked under the moustache
    s.rect(30, 25, 33, 25, FUR_DD)
    s.rect(31, 25, 32, 25, RED_D)


def hat(s):
    # cone flopping to his left (viewer's right), fur brim, pompom
    s.polygon([(22, 14), (25, 6), (31, 2), (40, 3), (47, 9), (49, 14), (41, 13), (41, 14)], RED)
    s.polygon([(38, 4), (47, 9), (49, 14), (43, 13)], RED_D)
    s.rect(21, 12, 42, 15, FUR)
    s.rect(21, 15, 42, 15, FUR_D)
    s.rect(39, 12, 42, 15, FUR_D)
    s.circle(50, 13, 3, FUR, fill=True)
    s.rect(51, 14, 53, 15, FUR_D)


HANDS = [(9, 15), (4, 18), (9, 15), (14, 16), (9, 15)]


def draw(s, hand):
    body(s)
    left_arm(s)
    right_arm(s, hand)
    head(s)
    hat(s)
    s.outline(INK, where="outside")


def build():
    s = sprite(64, 64)
    for i, hand in enumerate(HANDS):
        if i:
            s.add_frame(copy=False)
        s.frame(i + 1)
        draw(s, hand)
    s.set_duration(140, frames=list(range(2, len(HANDS) + 1)))
    s.set_duration(1200, frames=[1])  # hold the static pose between waves
    s.tag("wave", 1, len(HANDS))
    s.save_spritesheet(PUBLIC / "santa.png", layout="horizontal", json_path=None)
    s.save_gif(OUT / "santa.gif", scale=4, bg="#1e2f57")
    s.frame(1)
    s.preview(OUT / "santa-review.png", scale=6, bg="#1e2f57", labels=True, cols=5, frames=None)
    s.save_silhouette(OUT / "santa-silhouette.png", frame=1, scale=6)
    s.stats()
    print("ok")


if __name__ == "__main__":
    build()
