// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { PlotWithStall } from "@/lib/data/types";
import { applyPlotRow, applyStallRow, removeStall } from "@/lib/map/live";

const M = "11111111-1111-4111-8111-111111111111";
const plotRow = (over: Record<string, unknown> = {}) => ({
  id: "p1",
  market_id: M,
  code: "A1",
  col: 1,
  row: 2,
  width: 1,
  height: 1,
  stall_type: "hut",
  status: "free",
  created_at: "2026-11-28T10:00:00Z",
  ...over,
});
const stallRow = (over: Record<string, unknown> = {}) => ({
  id: "s1",
  market_id: M,
  plot_id: "p1",
  trader_id: null,
  slug: "new-bakery",
  name: "New Bakery",
  category: "food",
  description: "",
  products: ["Stollen"],
  image_path: null,
  ...over,
});

const free: PlotWithStall[] = [
  { id: "p1", marketId: M, code: "A1", col: 1, row: 2, width: 1, height: 1, status: "free", stall: null },
  { id: "p2", marketId: M, code: "A2", col: 2, row: 2, width: 1, height: 1, status: "free", stall: null },
];

describe("live map changes", () => {
  it("a new stall occupies its plot and is announced", () => {
    const { plots, announcement } = applyStallRow(free, M, stallRow());
    expect(plots[0]).toMatchObject({ status: "occupied", stall: { name: "New Bakery", category: "food" } });
    expect(plots[1]).toBe(free[1]);
    expect(announcement).toBe("New on the map: New Bakery, plot A1.");
  });

  it("the plot update that arrives after the stall keeps the stall", () => {
    const withStall = applyStallRow(free, M, stallRow()).plots;
    const { plots, announcement } = applyPlotRow(withStall, M, plotRow({ status: "occupied" }));
    expect(plots).toBe(withStall); // nothing visible changed
    expect(announcement).toBeNull();
  });

  it("a deleted stall frees its plot", () => {
    const withStall = applyStallRow(free, M, stallRow()).plots;
    const { plots, announcement } = removeStall(withStall, { id: "s1" });
    expect(plots[0]).toMatchObject({ status: "free", stall: null });
    expect(announcement).toBe("Plot A1 is free again.");
  });

  it("ignores rows of other markets, unknown stalls and invalid rows", () => {
    const other = "22222222-2222-4222-8222-222222222222";
    expect(applyStallRow(free, M, stallRow({ market_id: other })).plots).toBe(free);
    expect(applyStallRow(free, M, stallRow({ plot_id: "nope" })).plots).toBe(free);
    expect(applyStallRow(free, M, stallRow({ category: "weapons" })).plots).toBe(free);
    expect(applyPlotRow(free, M, plotRow({ market_id: other, status: "occupied" })).plots).toBe(free);
    expect(removeStall(free, { id: "not-here" }).plots).toBe(free);
    expect(removeStall(free, null).plots).toBe(free);
  });

  it("a plot marked unavailable drops its stall; a new plot is added in reading order", () => {
    const withStall = applyStallRow(free, M, stallRow()).plots;
    expect(applyPlotRow(withStall, M, plotRow({ status: "unavailable" })).plots[0]).toMatchObject({ status: "unavailable", stall: null });
    const added = applyPlotRow(free, M, plotRow({ id: "p0", code: "A0", col: 0 })).plots;
    expect(added.map((p) => p.code)).toEqual(["A0", "A1", "A2"]);
  });
});
