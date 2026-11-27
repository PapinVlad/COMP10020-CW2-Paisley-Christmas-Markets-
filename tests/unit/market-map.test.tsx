import { describe, expect, it } from "vitest";
import { plotLabel } from "@/components/market-map";
import type { PlotWithStall } from "@/lib/data/types";

const base = { id: "p", marketId: "m", col: 0, row: 0, width: 1, height: 1 };

describe("plotLabel (the accessible name of a plot button)", () => {
  it("names an occupied plot by code, category and stall", () => {
    const plot: PlotWithStall = {
      ...base, code: "A7", status: "occupied",
      stall: { id: "s", marketId: "m", plotId: "p", slug: "x", name: "Hans’s Glühwein Hütte", category: "drinks", description: "", products: ["Glühwein"], imagePath: null },
    };
    expect(plotLabel(plot)).toBe("Plot A7: drinks, Hans’s Glühwein Hütte");
  });

  it("says a free plot is available to traders", () => {
    expect(plotLabel({ ...base, code: "B3", status: "free", stall: null })).toBe("Plot B3: free, available to traders");
  });

  it("says an unavailable plot is not available", () => {
    expect(plotLabel({ ...base, code: "B6", status: "unavailable", stall: null })).toBe("Plot B6: not available");
  });
});
