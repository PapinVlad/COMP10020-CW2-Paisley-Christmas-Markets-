import { PixelCanvas } from "./pixel-canvas";

/*
 * A sleigh pulled by two reindeer, in silhouette (night-950), facing right.
 * It takes off from behind the town inside the arch, crosses the moon and
 * flies off to the right (CSS in app/globals.css, "Hero night scene").
 * No driver: our Santa is the one waving in the arch.
 * Two frames: legs stretched (a flying gallop) and legs tucked.
 */

export const SLEIGH_W = 46;
export const SLEIGH_H = 13;

const SLEIGH = [
  "...###",
  "..#####",
  "..######.....#",
  "#.######....##",
  "############",
  ".###########",
  "..#########",
  "...#.....#..#",
  "############",
];

const DEER_TOP = [
  "...........#.#",
  "..........#.#.",
  "..........##..",
  "..........###.",
  "..........####",
  ".........##...",
  "#.......##....",
  "##########....",
  ".#########....",
  ".#########....",
];

const DEER_LEGS = {
  stretched: [".##......##...", "##........##..", "#..........#.."],
  tucked: ["..#.#...#.#...", "..#..#..#..#.."],
} as const;

export type SleighFrame = keyof typeof DEER_LEGS;

function put(c: PixelCanvas, rows: readonly string[], ox: number, oy: number) {
  rows.forEach((row, y) => [...row].forEach((ch, x) => ch === "#" && c.set(ox + x, oy + y, "night-950")));
}

export function sleighFrame(frame: SleighFrame): PixelCanvas {
  const c = new PixelCanvas(SLEIGH_W, SLEIGH_H);
  put(c, SLEIGH, 0, 2);
  const deer = [...DEER_TOP, ...DEER_LEGS[frame]];
  put(c, deer, 16, 0);
  put(c, deer, 32, 0);
  // Reins at neck height: sleigh front to the first deer, first deer to the second.
  c.rect(12, 6, 4, 1, "night-950");
  c.rect(26, 6, 6, 1, "night-950");
  return c;
}
