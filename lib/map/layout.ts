/*
 * Map layout: which ground tile each cell shows. Pure, so it is unit-tested and
 * runs the same on the server and in the browser.
 *
 * Paths are derived from the plots, so a new market needs no hand-drawn map:
 * - huts face south, so a path runs along the row in front of every row of plots;
 * - wherever a column has no plots between the first and last plot columns,
 *   a path runs north-south through the gap (an aisle between hut clusters).
 * Trees are scattered on the remaining snow with a fixed hash, so they never move.
 */

export type GroundKind = "snow-a" | "snow-b" | "path-ew" | "path-ns";
export type Cell = { col: number; row: number; ground: GroundKind; tree: boolean };

type PlotBox = { col: number; row: number; width: number; height: number };

/** Deterministic 0..1 value for a cell, so the scenery is stable between renders. */
export function cellHash(col: number, row: number): number {
  let h = (col * 374761393 + row * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function layoutMap(size: { cols: number; rows: number }, plots: PlotBox[]): Cell[][] {
  const occupied = new Set<string>();
  for (const p of plots) {
    for (let r = p.row; r < p.row + p.height; r++) {
      for (let c = p.col; c < p.col + p.width; c++) occupied.add(`${c},${r}`);
    }
  }

  const ew = new Set<string>();
  const ns = new Set<string>();
  if (plots.length) {
    const minCol = Math.min(...plots.map((p) => p.col));
    const maxCol = Math.max(...plots.map((p) => p.col + p.width - 1));
    const minRow = Math.min(...plots.map((p) => p.row));
    const frontRows = new Set(plots.map((p) => p.row + p.height));
    const maxRow = Math.min(size.rows - 1, Math.max(...frontRows));

    // East-west paths in front of each row of huts, across the whole market.
    for (const r of frontRows) {
      if (r >= size.rows) continue;
      for (let c = minCol; c <= maxCol; c++) if (!occupied.has(`${c},${r}`)) ew.add(`${c},${r}`);
    }
    // North-south aisles through empty columns inside the market.
    for (let c = minCol; c <= maxCol; c++) {
      const hasPlot = plots.some((p) => c >= p.col && c < p.col + p.width);
      if (hasPlot) continue;
      for (let r = minRow; r <= maxRow; r++) {
        const key = `${c},${r}`;
        if (!occupied.has(key) && !ew.has(key)) ns.add(key);
      }
    }
  }

  const grid: Cell[][] = [];
  for (let row = 0; row < size.rows; row++) {
    const line: Cell[] = [];
    for (let col = 0; col < size.cols; col++) {
      const key = `${col},${row}`;
      const h = cellHash(col, row);
      const ground: GroundKind = ew.has(key) ? "path-ew" : ns.has(key) ? "path-ns" : h < 0.5 ? "snow-a" : "snow-b";
      // Trees only on open snow, never on a plot, a path, or the cell right behind a hut
      // (a tree there would hide the hut's roof).
      const behindHut = occupied.has(`${col},${row + 1}`);
      // Denser along the edges, so the market reads as a square framed by firs.
      const edge = row === 0 || col === 0 || col === size.cols - 1;
      const tree = ground.startsWith("snow") && !occupied.has(key) && !behindHut && h > (edge ? 0.55 : 0.85);
      line.push({ col, row, ground, tree });
    }
    grid.push(line);
  }
  return grid;
}
