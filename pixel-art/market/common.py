"""Shared palette and helpers for the market sprite set.

Every sprite is locked to the 16-colour market palette (lib/theme/palette.ts).
Sprites are drawn from character maps: one character per pixel, so the art is
readable and diff-able as text, and every build is deterministic.
"""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / ".claude" / "skills" / "pixel-art-studio" / "scripts"))

from pixelstudio import Sprite  # noqa: E402

PALETTE = {
    "night-950": "#101a33", "night-800": "#1e2f57", "night-600": "#34528a",
    "snow-50": "#f4f7fb", "snow-200": "#dce5ef", "frost-400": "#9db0c6",
    "wood-900": "#3a2418", "wood-700": "#6e4128", "wood-500": "#a8703f", "wood-300": "#dca468",
    "gold-500": "#f4b63c", "gold-200": "#ffe39a",
    "wine-700": "#8f1d2e", "wine-500": "#c9374a",
    "fir-800": "#1d4a3a", "fir-500": "#3f7f5d",
}
PAL = list(PALETTE.values())

OUT = Path(__file__).resolve().parent / "out"          # previews for review (not shipped)
PUBLIC = ROOT / "public" / "sprites"                     # 1x masters the site serves
OUT.mkdir(exist_ok=True)
PUBLIC.mkdir(parents=True, exist_ok=True)

# Base legend shared by all maps; sprites extend it with their own letters.
BASE = {
    ".": None,
    "K": PALETTE["night-950"],
    "N": PALETTE["night-800"],
    "n": PALETTE["night-600"],
    "S": PALETTE["snow-50"],
    "s": PALETTE["snow-200"],
    "f": PALETTE["frost-400"],
    "D": PALETTE["wood-900"],
    "W": PALETTE["wood-700"],
    "P": PALETTE["wood-500"],
    "L": PALETTE["wood-300"],
    "G": PALETTE["gold-500"],
    "g": PALETTE["gold-200"],
    "R": PALETTE["wine-500"],
    "r": PALETTE["wine-700"],
    "F": PALETTE["fir-500"],
    "E": PALETTE["fir-800"],
}


def sprite(w, h):
    return Sprite(w, h, palette=PAL)


def blit(s, rows, legend=None, ox=0, oy=0):
    """Paint a character map onto the current frame. Unknown letters raise."""
    lg = dict(BASE)
    if legend:
        lg.update(legend)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch not in lg:
                raise KeyError(f"unknown map letter {ch!r} at {x},{y}")
            if lg[ch] is not None:
                s.px(ox + x, oy + y, lg[ch])
    return s


def check_rows(name, rows, width):
    for i, r in enumerate(rows):
        if len(r) != width:
            raise ValueError(f"{name}: row {i} has {len(r)} px, expected {width}: {r!r}")
