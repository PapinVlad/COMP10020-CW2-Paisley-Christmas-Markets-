// @vitest-environment node
import { describe, expect, it } from "vitest";
import db from "@/mock/db.json";
import { layoutMap, type Cell } from "@/lib/map/layout";
import {
  corners,
  outAndBack,
  pathCells,
  planWalk,
  planWalkers,
  routeLength,
  trimTail,
  walkerCss,
  walkKeyframes,
  type Point,
} from "@/lib/map/walkers";

const p = (col: number, row: number): Point => ({ col, row });
const plot = (col: number, row: number) => ({ col, row, width: 1, height: 1 });
const onPath = (grid: Cell[][], pt: Point) => grid[pt.row]?.[pt.col]?.ground.startsWith("path") ?? false;

// Two huts, a gap column, two huts; the path runs along row 2 and an aisle up column 3.
//   . . . . . . .
//   . H H | H H .
//   . = = = = = .
const small = layoutMap({ cols: 7, rows: 4 }, [plot(1, 1), plot(2, 1), plot(4, 1), plot(5, 1)]);

const markets = db.markets.map((m) => {
  const plots = db.plots.filter((pl) => pl.market_id === m.id);
  return [m.slug, layoutMap({ cols: m.map_cols, rows: m.map_rows }, plots)] as const;
});

describe("planWalk", () => {
  const walk = planWalk(small, p(1, 2), 20, 1);

  it("moves one path cell at a time", () => {
    expect(walk).toHaveLength(21);
    for (let i = 1; i < walk.length; i++) {
      expect(Math.abs(walk[i].col - walk[i - 1].col) + Math.abs(walk[i].row - walk[i - 1].row)).toBe(1);
      expect(onPath(small, walk[i]), `step ${i} at ${walk[i].col},${walk[i].row}`).toBe(true);
    }
  });

  it("only turns straight back at a dead end", () => {
    const deadEnd = (pt: Point) =>
      [p(1, 0), p(-1, 0), p(0, 1), p(0, -1)].filter((d) => onPath(small, p(pt.col + d.col, pt.row + d.row))).length === 1;
    for (let i = 2; i < walk.length; i++) {
      const back = walk[i].col === walk[i - 2].col && walk[i].row === walk[i - 2].row;
      if (back) expect(deadEnd(walk[i - 1]), `doubled back at ${walk[i - 1].col},${walk[i - 1].row}`).toBe(true);
    }
  });

  it("stays put when it does not start on a path", () => {
    expect(planWalk(small, p(0, 0), 10, 1)).toEqual([p(0, 0)]);
  });

  it("is deterministic for a seed", () => {
    expect(planWalk(small, p(1, 2), 20, 1)).toEqual(walk);
  });
});

describe("route shaping", () => {
  it("corners keeps the start, each turn and the end", () => {
    expect(corners([p(0, 0), p(1, 0), p(2, 0), p(2, 1), p(2, 2), p(1, 2)])).toEqual([p(0, 0), p(2, 0), p(2, 2), p(1, 2)]);
    expect(corners([p(0, 0), p(1, 0)])).toEqual([p(0, 0), p(1, 0)]);
  });

  it("corners treats a reversal as a corner", () => {
    expect(corners([p(0, 0), p(1, 0), p(2, 0), p(1, 0)])).toEqual([p(0, 0), p(2, 0), p(1, 0)]);
  });

  it("trimTail drops a last leg shorter than two tiles", () => {
    expect(trimTail([p(0, 0), p(5, 0), p(5, 1)])).toEqual([p(0, 0), p(5, 0)]);
  });

  it("trimTail drops a last leg that only retraces the one before", () => {
    expect(trimTail([p(0, 0), p(6, 0), p(3, 0)])).toEqual([p(0, 0), p(6, 0)]);
  });

  it("trimTail keeps a long walk back past the start (a real dead-end turn)", () => {
    const route = [p(4, 0), p(0, 0), p(9, 0)];
    expect(trimTail(route)).toEqual(route);
  });

  it("outAndBack returns to where it began", () => {
    expect(outAndBack([p(0, 0), p(3, 0), p(3, 2)])).toEqual([p(0, 0), p(3, 0), p(3, 2), p(3, 0), p(0, 0)]);
  });

  it("routeLength sums the legs in tiles", () => {
    expect(routeLength([p(0, 0), p(3, 0), p(3, 2), p(3, 0), p(0, 0)])).toBe(10);
  });
});

describe("walkKeyframes", () => {
  const frames = walkKeyframes([p(0, 0), p(3, 0), p(3, 2), p(3, 0), p(0, 0)]);

  it("spreads the corners by distance, so the walker keeps a constant speed", () => {
    expect(frames.map((f) => f.offset)).toEqual([0, 30, 50, 70, 100]);
  });

  it("faces the way each east-west leg goes, and keeps facing on north-south legs", () => {
    expect(frames.map((f) => f.facing)).toEqual([1, 1, 1, -1, -1]);
  });

  it("sets off facing its first east-west leg, even after a north-south start", () => {
    expect(walkKeyframes([p(2, 0), p(2, 2), p(0, 2), p(2, 2), p(2, 0)])[0].facing).toBe(-1);
  });
});

describe("planWalkers", () => {
  it("returns nobody for a market with no paths", () => {
    expect(planWalkers(layoutMap({ cols: 4, rows: 4 }, []))).toEqual([]);
  });

  it.each(markets)("%s: one visitor per east-west path, plus Father Christmas", (_slug, grid) => {
    const rows = new Set(pathCells(grid).filter((c) => grid[c.row][c.col].ground === "path-ew").map((c) => c.row));
    const walkers = planWalkers(grid);
    expect(walkers.filter((w) => w.sprite !== "santaWalk")).toHaveLength(rows.size);
    expect(walkers.filter((w) => w.sprite === "santaWalk")).toHaveLength(1);
  });

  it.each(markets)("%s: every route stays on the paths and loops back to its start", (_slug, grid) => {
    for (const w of planWalkers(grid)) {
      const pts = w.waypoints;
      expect(pts[0], w.id).toEqual(pts[pts.length - 1]);
      for (let i = 1; i < pts.length; i++) {
        const [a, b] = [pts[i - 1], pts[i]];
        expect(a.col === b.col || a.row === b.row, `${w.id}: leg ${i} is straight`).toBe(true);
        // every cell along the leg, ends included, is paving
        const steps = Math.abs(b.col - a.col) + Math.abs(b.row - a.row);
        for (let s = 0; s <= steps; s++) {
          const cell = p(a.col + Math.sign(b.col - a.col) * s, a.row + Math.sign(b.row - a.row) * s);
          expect(onPath(grid, cell), `${w.id}: ${cell.col},${cell.row}`).toBe(true);
        }
      }
    }
  });

  it.each(markets)("%s: timing is per tile walked, and start points are staggered", (_slug, grid) => {
    const walkers = planWalkers(grid);
    for (const w of walkers) {
      const msPerTile = w.sprite === "santaWalk" ? 1250 : 1000;
      expect(w.durationMs).toBe(routeLength(w.waypoints) * msPerTile);
      expect(w.delayMs).toBeLessThanOrEqual(0);
      expect(-w.delayMs).toBeLessThan(w.durationMs);
    }
    expect(planWalkers(grid)).toEqual(walkers); // the server and the browser agree
  });
});

describe("walkerCss", () => {
  const [walker] = planWalkers(small);
  const { route, face, css } = walkerCss("«r1»:", walker);

  it("names its keyframes with CSS-safe identifiers", () => {
    expect(route).toMatch(/^walk-[a-zA-Z0-9_-]+$/);
    expect(face).toMatch(/^face-[a-zA-Z0-9_-]+$/);
  });

  it("writes a route in tile units and a facing flip, from 0% to 100%", () => {
    expect(css).toContain(`@keyframes ${route}{0%{transform:translate(calc(var(--tile)*`);
    expect(css).toContain(`@keyframes ${face}{0%{transform:scaleX(`);
    expect(css.match(/100%\{/g)).toHaveLength(2);
  });
});
