/*
 * Walking visitors: routes over the map's paths. Pure and deterministic, so the
 * server and the browser render the same routes and the unit tests can pin them.
 *
 * A route is a walk over path cells (no stepping on plots or snow) that never
 * turns straight back unless it reaches a dead end. Each walker goes out along
 * its route and back again, so the loop is seamless whatever shape the paths are.
 * The CSS animation moves through the route's corners at a constant speed.
 */
import { cellHash, type Cell } from "./layout";

export type Point = { col: number; row: number };
export type WalkerSprite = "visitorA" | "visitorB" | "visitorC" | "santaWalk";
export type Walker = {
  id: string;
  sprite: WalkerSprite;
  /** Corners of the route in tile units, out and back: first point === last point. */
  waypoints: Point[];
  durationMs: number;
  /** Negative, so walkers start part-way through their loop and never move in step. */
  delayMs: number;
};
export type Keyframe = { offset: number; col: number; row: number; facing: 1 | -1 };

const key = (p: Point) => `${p.col},${p.row}`;
const DIRS: Point[] = [
  { col: 1, row: 0 },
  { col: 0, row: 1 },
  { col: -1, row: 0 },
  { col: 0, row: -1 },
];

/** Every path cell (east-west paving or a north-south aisle). */
export function pathCells(grid: Cell[][]): Point[] {
  return grid.flat().filter((c) => c.ground.startsWith("path")).map(({ col, row }) => ({ col, row }));
}

/**
 * A walk of up to `steps` cells from `start`, one path cell at a time.
 * It keeps going straight when it can, turns at junctions by a fixed hash,
 * and only doubles back at a dead end.
 */
export function planWalk(grid: Cell[][], start: Point, steps: number, seed: number): Point[] {
  const onPath = new Set(pathCells(grid).map(key));
  if (!onPath.has(key(start))) return [start];
  const walk: Point[] = [start];
  const visits = new Map<string, number>([[key(start), 1]]);
  let dir: Point | null = null;
  for (let i = 0; i < steps; i++) {
    const here = walk[walk.length - 1];
    const step = (d: Point) => ({ col: here.col + d.col, row: here.row + d.row });
    const options = DIRS.filter((d) => onPath.has(key(step(d))));
    if (!options.length) break; // a single path cell: nowhere to go
    const forward = options.filter((d) => !dir || d.col !== -dir.col || d.row !== -dir.row);
    const open = forward.length ? forward : options; // dead end: turn round
    // Prefer cells walked least, so wide aisles do not trap a walker in a little square.
    const least = Math.min(...open.map((d) => visits.get(key(step(d))) ?? 0));
    const choices = open.filter((d) => (visits.get(key(step(d))) ?? 0) === least);
    const heading = dir;
    const straight: Point | undefined = heading ? choices.find((d) => d.col === heading.col && d.row === heading.row) : undefined;
    const h = cellHash(here.col + seed * 31, here.row + seed * 17);
    // At a junction, carry straight on two times in three.
    const next: Point = straight && (choices.length === 1 || h < 0.66) ? straight : choices[Math.floor(h * choices.length) % choices.length];
    dir = next;
    const to = step(next);
    visits.set(key(to), (visits.get(key(to)) ?? 0) + 1);
    walk.push(to);
  }
  return walk;
}

/** Keeps only the corners of a cell-by-cell walk (the start, every turn and the end). */
export function corners(walk: Point[]): Point[] {
  if (walk.length <= 2) return walk.slice();
  const out = [walk[0]];
  for (let i = 1; i < walk.length - 1; i++) {
    const a = walk[i - 1];
    const b = walk[i];
    const c = walk[i + 1];
    const turns = b.col - a.col !== c.col - b.col || b.row - a.row !== c.row - b.row;
    if (turns) out.push(b);
  }
  out.push(walk[walk.length - 1]);
  return out;
}

/**
 * Drops a twitchy ending: a last leg under two tiles, or one that only retraces
 * part of the leg before it (it turned at a dead end, then the walk ran out).
 * The out-and-back loop walks those cells again on the way back anyway.
 */
export function trimTail(points: Point[]): Point[] {
  const out = points.slice();
  while (out.length > 2) {
    const [a, b, c] = out.slice(-3);
    const last = { col: c.col - b.col, row: c.row - b.row };
    const prev = { col: b.col - a.col, row: b.row - a.row };
    const lastLen = Math.abs(last.col) + Math.abs(last.row);
    const prevLen = Math.abs(prev.col) + Math.abs(prev.row);
    const retraces = Math.sign(last.col) === -Math.sign(prev.col) && Math.sign(last.row) === -Math.sign(prev.row) && lastLen <= prevLen;
    if (lastLen >= 2 && !retraces) break;
    out.pop();
  }
  return out;
}

/** Out along the route and back: a, b, c → a, b, c, b, a. */
export function outAndBack(points: Point[]): Point[] {
  return [...points, ...points.slice(0, -1).reverse()];
}

/** Length of a route in tiles (legs are straight, so this is a sum of axis distances). */
export function routeLength(points: Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.abs(points[i].col - points[i - 1].col) + Math.abs(points[i].row - points[i - 1].row);
  }
  return total;
}

/**
 * Keyframes at constant speed: each corner's offset is its share of the
 * distance walked. `facing` is the direction of the leg that starts there
 * (1 = right, -1 = left); a north-south leg keeps the last east-west facing.
 */
export function walkKeyframes(points: Point[]): Keyframe[] {
  const total = routeLength(points);
  let walked = 0;
  let facing: 1 | -1 = 1;
  // Start facing the first east-west leg, so a walker never sets off backwards.
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].col - points[i - 1].col;
    if (dx) {
      facing = dx > 0 ? 1 : -1;
      break;
    }
  }
  return points.map((p, i) => {
    if (i > 0) walked += Math.abs(p.col - points[i - 1].col) + Math.abs(p.row - points[i - 1].row);
    const dx = i < points.length - 1 ? points[i + 1].col - p.col : 0;
    if (dx) facing = dx > 0 ? 1 : -1;
    const offset = total ? Math.round((walked / total) * 10000) / 100 : 0;
    return { offset, col: p.col, row: p.row, facing };
  });
}

const VISITOR_SPRITES: WalkerSprite[] = ["visitorA", "visitorB", "visitorC"];

/**
 * The walkers for a map: one visitor on each east-west path (starting at a
 * hashed cell along it) and Father Christmas on a longer round. Speeds are in
 * tiles per second; a 4-frame step at 150 ms covers about one tile.
 */
export function planWalkers(
  grid: Cell[][],
  { visitorSteps = 14, santaSteps = 40, msPerTile = 1000, santaMsPerTile = 1250 } = {},
): Walker[] {
  const paths = pathCells(grid);
  if (!paths.length) return [];

  const rows = [...new Set(paths.filter((p) => grid[p.row][p.col].ground === "path-ew").map((p) => p.row))].sort((a, b) => a - b);
  const walkers: Walker[] = [];

  rows.forEach((row, i) => {
    const cells = paths.filter((p) => p.row === row && grid[p.row][p.col].ground === "path-ew");
    const start = cells[Math.floor(cellHash(i, row) * cells.length) % cells.length];
    const waypoints = outAndBack(trimTail(corners(planWalk(grid, start, visitorSteps, i + 1))));
    const length = routeLength(waypoints);
    if (!length) return;
    const durationMs = length * msPerTile;
    walkers.push({
      id: `visitor-${i}`,
      sprite: VISITOR_SPRITES[i % VISITOR_SPRITES.length],
      waypoints,
      durationMs,
      delayMs: -Math.round(cellHash(row, i + 7) * durationMs),
    });
  });

  // Santa starts at the west end of the first path and takes the long way round.
  const first = paths.filter((p) => p.row === rows[0]).sort((a, b) => a.col - b.col)[0] ?? paths[0];
  const round = outAndBack(trimTail(corners(planWalk(grid, first, santaSteps, 99))));
  const length = routeLength(round);
  if (length) {
    walkers.push({ id: "santa", sprite: "santaWalk", waypoints: round, durationMs: length * santaMsPerTile, delayMs: 0 });
  }
  return walkers;
}

/** Turns a number into a CSS-safe identifier fragment. */
function cssId(s: string): string {
  return s.replace(/[^a-zA-Z0-9_-]/g, "");
}

/**
 * The two @keyframes a walker needs: its route (transform in tile units, so it
 * follows the map's responsive tile size) and its facing (a flip at each corner).
 */
export function walkerCss(prefix: string, walker: Walker): { route: string; face: string; css: string } {
  const route = `walk-${cssId(prefix)}-${cssId(walker.id)}`;
  const face = `face-${cssId(prefix)}-${cssId(walker.id)}`;
  const frames = walkKeyframes(walker.waypoints);
  const move = frames
    .map((f) => `${f.offset}%{transform:translate(calc(var(--tile)*${f.col}),calc(var(--tile)*${f.row}))}`)
    .join("");
  const flip = frames.map((f) => `${f.offset}%{transform:scaleX(${f.facing})}`).join("");
  return { route, face, css: `@keyframes ${route}{${move}}@keyframes ${face}{${flip}}` };
}
