// @vitest-environment node
import { describe, expect, it } from "vitest";
import db from "@/mock/db.json";
import { cellHash, layoutMap } from "@/lib/map/layout";

const plot = (col: number, row: number) => ({ col, row, width: 1, height: 1 });

describe("layoutMap", () => {
  // Two huts, a gap column, two huts:  . H H . H H .
  const plots = [plot(1, 1), plot(2, 1), plot(4, 1), plot(5, 1)];
  const grid = layoutMap({ cols: 7, rows: 4 }, plots);

  it("returns one cell per grid position, row by row", () => {
    expect(grid).toHaveLength(4);
    expect(grid.every((row) => row.length === 7)).toBe(true);
    expect(grid[2][3]).toMatchObject({ col: 3, row: 2 });
  });

  it("runs an east-west path along the front of the huts, across the market's width", () => {
    const front = grid[2].filter((c) => c.ground === "path-ew").map((c) => c.col);
    expect(front).toEqual([1, 2, 3, 4, 5]);
  });

  it("runs a north-south aisle through the empty column between hut groups", () => {
    expect(grid[1][3].ground).toBe("path-ns");
    expect(grid[0][3].ground).not.toBe("path-ns"); // the aisle starts at the first row of huts
  });

  it("never puts a path or a tree on a plot", () => {
    for (const p of plots) {
      const cell = grid[p.row][p.col];
      expect(cell.ground.startsWith("snow")).toBe(true);
      expect(cell.tree).toBe(false);
    }
  });

  it("never puts a tree right behind a hut, where it would hide the roof", () => {
    for (const p of plots) expect(grid[p.row - 1][p.col].tree).toBe(false);
  });

  it("is deterministic", () => {
    expect(layoutMap({ cols: 7, rows: 4 }, plots)).toEqual(grid);
    expect(cellHash(3, 5)).toBe(cellHash(3, 5));
    expect(cellHash(3, 5)).toBeGreaterThanOrEqual(0);
    expect(cellHash(3, 5)).toBeLessThanOrEqual(1);
  });

  it("handles a market with no plots yet", () => {
    const empty = layoutMap({ cols: 4, rows: 4 }, []);
    expect(empty.flat().every((c) => c.ground.startsWith("snow"))).toBe(true);
  });

  it.each(db.markets.map((m) => [m.slug, m] as const))("%s: every plot sits next to a path", (_slug, market) => {
    const marketPlots = db.plots.filter((p) => p.market_id === market.id);
    const g = layoutMap({ cols: market.map_cols, rows: market.map_rows }, marketPlots);
    for (const p of marketPlots) {
      const below = g[p.row + 1]?.[p.col];
      expect(below?.ground, `plot ${p.code}`).toBe("path-ew");
    }
  });
});
