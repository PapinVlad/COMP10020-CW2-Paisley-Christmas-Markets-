import type { PaletteToken } from "@/lib/theme/palette";
import { PixelCanvas } from "./pixel-canvas";

/*
 * The hero's night scene, drawn in code on the arch's art-pixel grid (one art
 * pixel = --s CSS pixels, the same whole-number scale as the Schwibbogen and
 * Santa). Light comes from the top left, like the map sprites. Pure data: the
 * component in components/hero/night-scene.tsx only renders it.
 *
 * Layout, in art pixels across a strip centred under the arch:
 *   - a repeating row of low houses along the bottom (a pattern tile), never
 *     taller than Santa's knees, so it can run behind the arch;
 *   - on the left, taller town houses and a church with a spire;
 *   - on the right, a Christmas tree and a Ferris wheel whose cabin lights chase.
 */

export const SKYLINE_W = 800;
export const SKYLINE_H = 64;
export const CX = SKYLINE_W / 2;
/** The arch (components/hero/schwibbogen.tsx) is 144 art pixels wide, centred. */
export const ARCH_HALF = 72;
/** Santa's sprite is 64 wide and stands in the middle; his belt is 24 px above the ground. */
export const SANTA_HALF = 32;
export const SANTA_BELT = 24;

const GROUND = SKYLINE_H - 1;

/** Deterministic "random" for window lights: the same scene on every render and every server. */
function hash(x: number, y: number) {
  let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

type HouseOpts = { roof?: "gable" | "flat"; chimney?: boolean; windows?: "small" | "tall" | "none" };

/**
 * A house standing on the canvas's bottom row: a dark body with lit windows and a
 * 45° roof whose edges hold snow (frost-400). Width w, body height `body`.
 */
export function house(c: PixelCanvas, x: number, w: number, body: number, opts: HouseOpts = {}) {
  const ground = c.height - 1;
  const top = ground - body + 1;
  c.rect(x, top, w, body, "night-950");

  if ((opts.roof ?? "gable") === "gable") {
    const r = Math.ceil(w / 2);
    for (let k = 0; k < r; k++) {
      const y = top - r + k;
      const span = w % 2 === 0 ? 2 * k + 2 : 2 * k + 1;
      const x0 = x + Math.floor((w - span) / 2);
      c.rect(x0, y, span, 1, "night-950");
      c.set(x0, y, "frost-400"); // snow on the slopes
      if (k === 0) c.rect(x0, y, span, 1, "frost-400");
    }
    if (opts.chimney) {
      const cx = x + w - 4;
      c.rect(cx, top - r + Math.floor(r / 2) - 2, 2, 3, "night-950");
      c.rect(cx, top - r + Math.floor(r / 2) - 3, 2, 1, "frost-400");
    }
  } else {
    c.rect(x, top - 1, w, 1, "frost-400"); // a snowy flat roof
  }

  const windows = opts.windows ?? "small";
  if (windows === "none") return;
  const wh = windows === "tall" ? 3 : 2;
  for (let wy = top + 2; wy + wh - 1 <= ground - 2; wy += wh + 2) {
    for (let wx = x + 2; wx + 1 <= x + w - 3; wx += 4) {
      const n = hash(wx, wy) % 8;
      if (n < 4) continue; // half the rooms are dark: a sleepy town, not a lit grid
      c.rect(wx, wy, 2, wh, n === 7 ? "gold-200" : "gold-500");
    }
  }
}

/** The repeating row of low houses: one 96 × 18 tile. Tallest roof 17 px, below Santa's belt. */
export const HOUSE_TILE_W = 96;
export const HOUSE_TILE_H = 18;

export function houseTile(): PixelCanvas {
  const c = new PixelCanvas(HOUSE_TILE_W, HOUSE_TILE_H);
  const row: [x: number, w: number, body: number, opts?: HouseOpts][] = [
    [0, 14, 8],
    [14, 12, 11, { chimney: true }],
    [26, 18, 7],
    [44, 10, 11],
    [54, 16, 7, { chimney: true }],
    [70, 12, 9],
    [82, 14, 6],
  ];
  for (const [x, w, body, opts] of row) house(c, x, w, body, opts);
  return c;
}

function church(c: PixelCanvas, x: number) {
  // Tower: 10 wide, 36 tall, then a spire narrowing to a point, with a gold ball on top.
  const towerTop = GROUND - 36 + 1;
  c.rect(x, towerTop, 10, 36, "night-950");
  const spire = 14;
  for (let j = 0; j < spire; j++) {
    const half = 1 + Math.floor((j * 4) / spire); // 1..4
    const y = towerTop - spire + j;
    c.rect(x + 5 - half, y, half * 2, 1, "night-950");
    c.set(x + 5 - half, y, "frost-400");
  }
  c.set(x + 4, towerTop - spire - 1, "gold-500");
  c.rect(x + 4, towerTop + 4, 2, 2, "gold-200"); // clock face
  c.rect(x + 4, towerTop + 10, 2, 3, "gold-500"); // belfry
  c.rect(x, towerTop, 10, 1, "frost-400");
  // Nave beside the tower, tall lit windows.
  house(c, x + 10, 20, 14, { windows: "tall" });
}

function christmasTree(c: PixelCanvas, cx: number) {
  // Trunk, three tiers of branches, a gold star, a few coloured baubles.
  c.rect(cx - 1, GROUND - 2, 2, 3, "wood-900");
  const tiers = [
    { top: 30, rows: 10, w0: 2 },
    { top: 37, rows: 12, w0: 4 },
    { top: 46, rows: 15, w0: 6 },
  ];
  for (const t of tiers) {
    for (let k = 0; k < t.rows; k++) {
      const half = t.w0 / 2 + Math.floor(k * 0.6);
      const y = t.top + k;
      c.rect(cx - half, y, half * 2, 1, "fir-800");
      c.rect(cx - half, y, Math.max(1, Math.floor(half / 2)), 1, "fir-500"); // lit left side
    }
  }
  // star
  c.rect(cx - 1, 27, 2, 3, "gold-200");
  c.rect(cx - 2, 28, 4, 1, "gold-200");
  const baubles: [number, number, PaletteToken][] = [
    [-3, 36, "wine-500"],
    [2, 40, "gold-500"],
    [-5, 45, "snow-50"],
    [4, 49, "wine-500"],
    [-1, 53, "gold-500"],
    [-7, 57, "wine-500"],
    [6, 56, "snow-50"],
  ];
  for (const [dx, y, t] of baubles) c.set(cx + dx, y, t);
}

/** Ferris wheel geometry: rim, spokes and an A-frame stand. Cabin lights are separate (they animate). */
export const WHEEL = { cx: CX + 130, cy: 31, r: 22, cabins: 8 } as const;

function ferrisWheel(c: PixelCanvas) {
  const { cx, cy, r } = WHEEL;
  // A-frame legs from the hub to the ground, two pixels thick.
  for (const dir of [-1, 1]) {
    for (let y = cy; y <= GROUND; y++) {
      const x = Math.round(cx + (dir * (y - cy) * 10) / (GROUND - cy));
      c.rect(dir < 0 ? x - 1 : x, y, 2, 1, "night-950");
    }
  }
  // spokes
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8;
    for (let d = 2; d < r; d++) c.set(Math.round(cx + d * Math.cos(a)), Math.round(cy + d * Math.sin(a)), "night-600");
  }
  // rim
  for (let y = cy - r - 1; y <= cy + r + 1; y++) {
    for (let x = cx - r - 1; x <= cx + r + 1; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (Math.abs(d - r) < 0.55) c.set(x, y, "night-600");
    }
  }
  c.rect(cx - 1, cy - 1, 2, 2, "gold-500"); // hub
}

/** Where the cabin lights hang (top-left pixel of each 2 × 2 light), clockwise from the top. */
export function wheelCabins(): { x: number; y: number }[] {
  const { cx, cy, r, cabins } = WHEEL;
  return Array.from({ length: cabins }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / cabins;
    return { x: Math.round(cx + r * Math.cos(a)) - 1, y: Math.round(cy + r * Math.sin(a)) };
  });
}

/** Landmarks drawn over the house row. */
export function skyline(): PixelCanvas {
  const c = new PixelCanvas(SKYLINE_W, SKYLINE_H);
  // Left of the arch: a run of taller town houses, then the church.
  house(c, CX - 164, 14, 20, { chimney: true });
  house(c, CX - 150, 14, 24);
  house(c, CX - 136, 12, 16, { chimney: true });
  house(c, CX - 124, 12, 12);
  church(c, CX - 112);
  house(c, CX - 82, 10, 10, { roof: "flat" });
  // Right of the arch: the Christmas tree, the Ferris wheel, more houses.
  christmasTree(c, CX + 88);
  house(c, CX + 100, 8, 9, { roof: "flat", windows: "none" }); // the wheel's ticket booth
  ferrisWheel(c);
  house(c, CX + 156, 14, 18, { chimney: true });
  house(c, CX + 170, 12, 22);
  return c;
}

/** Moon: a 20 px disc in a 24 px box, lit from the top left, a few craters, a dithered halo. */
export const MOON_SIZE = 24;

export function moon(): PixelCanvas {
  const c = new PixelCanvas(MOON_SIZE, MOON_SIZE);
  const m = MOON_SIZE / 2;
  for (let y = 0; y < MOON_SIZE; y++) {
    for (let x = 0; x < MOON_SIZE; x++) {
      const dx = x + 0.5 - m;
      const dy = y + 0.5 - m;
      const d = Math.hypot(dx, dy);
      if (d < 10) {
        // the lower right limb turns away from the light
        const shade = Math.hypot(dx - 3, dy - 3) > 9.5 && dx + dy > 4;
        c.set(x, y, shade ? "snow-200" : "snow-50");
      } else if (d < 11.5 && (x + y) % 2 === 0) {
        c.set(x, y, "night-600"); // halo, dithered
      }
    }
  }
  const craters: [number, number][] = [
    [8, 7],
    [9, 7],
    [14, 10],
    [7, 13],
    [8, 13],
    [12, 15],
    [15, 15],
  ];
  for (const [x, y] of craters) c.set(x, y, "snow-200");
  return c;
}

/**
 * Stars at the sides of the sky, clear of the centred text column. Positions are
 * percentages of the hero; a few twinkle (their arms blink, the centre stays).
 */
export type Star = { left: number; top: number; kind: "dot" | "cross"; twinkle?: number };

export const STARS: readonly Star[] = [
  { left: 3, top: 9, kind: "cross", twinkle: 0 },
  { left: 9, top: 22, kind: "dot" },
  { left: 5, top: 36, kind: "dot" },
  { left: 12, top: 44, kind: "cross", twinkle: 1 },
  { left: 2, top: 58, kind: "dot" },
  { left: 8, top: 66, kind: "cross", twinkle: 2 },
  { left: 13, top: 12, kind: "dot" },
  { left: 96, top: 26, kind: "cross", twinkle: 3 },
  { left: 90, top: 14, kind: "dot" },
  { left: 93, top: 40, kind: "dot" },
  { left: 88, top: 50, kind: "cross", twinkle: 4 },
  { left: 97, top: 62, kind: "dot" },
  { left: 91, top: 72, kind: "dot" },
  { left: 86, top: 30, kind: "cross", twinkle: 5 },
];
