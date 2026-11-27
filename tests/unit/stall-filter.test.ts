// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { PlotWithStall } from "@/lib/data/types";
import { filterDirectory, isFiltering, noFilter, normalise, queryWords, resultSummary, stallMatches } from "@/lib/stalls/filter";
import type { StallCategory } from "@/lib/theme/categories";

let n = 0;
function plot(category: StallCategory | null, name = "", products: string[] = [], description = ""): PlotWithStall {
  n += 1;
  const id = `p${n}`;
  return {
    id, marketId: "m", code: `A${n}`, col: n, row: 0, width: 1, height: 1,
    status: category ? "occupied" : "free",
    stall: category
      ? { id: `s${n}`, marketId: "m", plotId: id, slug: `s${n}`, name, category, description, products, imagePath: null }
      : null,
  };
}

const plots = [
  plot("drinks", "Hans’s Glühwein Hütte", ["Glühwein", "Kinderpunsch"], "Mulled wine to an old Franconian recipe."),
  plot("drinks", "Heiße Schokolade", ["Hot chocolate", "Marshmallows"], "Thick hot chocolate with cream."),
  plot("food", "Stollen & Co", ["Stollen", "Marzipan"], "Dresden-style Stollen by the slice."),
  plot("crafts", "The Candle Workshop", ["Beeswax candles", "Tea lights"], "Candles rolled in front of you."),
  plot(null), // a free plot
];
const [hans, heisse, stollen, candles] = plots.map((p) => p.stall!);
const names = (r: ReturnType<typeof filterDirectory>) => r.matches.map((p) => p.stall.name);

describe("normalise and queryWords", () => {
  it("ignores case, accents and ß", () => {
    expect(normalise("Glühwein")).toBe("gluhwein");
    expect(normalise("HEIẞE Schokolade")).toBe("heisse schokolade");
    expect(normalise("Crème brûlée")).toBe("creme brulee");
  });

  it("splits a query into words and drops blank space", () => {
    expect(queryWords("  hot   chocolate ")).toEqual(["hot", "chocolate"]);
    expect(queryWords("   ")).toEqual([]);
    expect(queryWords("")).toEqual([]);
  });
});

describe("stallMatches", () => {
  it("finds a stall without the umlaut, in any case", () => {
    expect(stallMatches(hans, { category: "all", query: "gluhwein" })).toBe(true);
    expect(stallMatches(hans, { category: "all", query: "GLÜHWEIN" })).toBe(true);
    expect(stallMatches(heisse, { category: "all", query: "heisse" })).toBe(true);
  });

  it("searches the name, the products, the description and the category label", () => {
    expect(stallMatches(stollen, { category: "all", query: "marzipan" })).toBe(true); // product
    expect(stallMatches(stollen, { category: "all", query: "dresden" })).toBe(true); // description
    expect(stallMatches(candles, { category: "all", query: "crafts" })).toBe(true); // category label
    expect(stallMatches(candles, { category: "all", query: "workshop" })).toBe(true); // name
  });

  it("needs every word to match, in any order", () => {
    expect(stallMatches(heisse, { category: "all", query: "chocolate hot" })).toBe(true);
    expect(stallMatches(heisse, { category: "all", query: "hot wine" })).toBe(false);
  });

  it("matches part of a word, so results appear while typing", () => {
    expect(stallMatches(candles, { category: "all", query: "cand" })).toBe(true);
  });

  it("applies the category before the search", () => {
    expect(stallMatches(hans, { category: "food", query: "" })).toBe(false);
    expect(stallMatches(hans, { category: "drinks", query: "" })).toBe(true);
    expect(stallMatches(heisse, { category: "food", query: "chocolate" })).toBe(false);
  });
});

describe("filterDirectory", () => {
  it("with no filter, returns every stall and never a free plot", () => {
    const r = filterDirectory(plots, noFilter);
    expect(names(r)).toEqual(["Hans’s Glühwein Hütte", "Heiße Schokolade", "Stollen & Co", "The Candle Workshop"]);
    expect(r.matchIds.has(plots[4].id)).toBe(false);
  });

  it("keeps the map order and gives the matching plot ids for the map", () => {
    const r = filterDirectory(plots, { category: "drinks", query: "" });
    expect(names(r)).toEqual(["Hans’s Glühwein Hütte", "Heiße Schokolade"]);
    expect([...r.matchIds]).toEqual([plots[0].id, plots[1].id]);
  });

  it("counts each category for the current search, whatever category is chosen", () => {
    expect(filterDirectory(plots, noFilter).counts).toEqual({ all: 4, food: 1, drinks: 2, crafts: 1, gifts: 0 });
    const searching = filterDirectory(plots, { category: "food", query: "chocolate" });
    expect(searching.counts).toEqual({ all: 1, food: 0, drinks: 1, crafts: 0, gifts: 0 });
    expect(searching.matches).toHaveLength(0);
  });

  it("returns nothing for a search with no match", () => {
    const r = filterDirectory(plots, { category: "all", query: "surfboards" });
    expect(r.matches).toEqual([]);
    expect(r.matchIds.size).toBe(0);
  });
});

describe("isFiltering and resultSummary", () => {
  it("treats blank search as no filter", () => {
    expect(isFiltering(noFilter)).toBe(false);
    expect(isFiltering({ category: "all", query: "   " })).toBe(false);
    expect(isFiltering({ category: "gifts", query: "" })).toBe(true);
    expect(isFiltering({ category: "all", query: "x" })).toBe(true);
  });

  it("says what the visitor is looking at", () => {
    expect(resultSummary(14, noFilter)).toBe("14 stalls");
    expect(resultSummary(1, noFilter)).toBe("1 stall");
    expect(resultSummary(3, { category: "drinks", query: "" })).toBe("3 drinks stalls");
    expect(resultSummary(1, { category: "all", query: "  gluhwein " })).toBe("1 stall matches “gluhwein”");
    expect(resultSummary(2, { category: "drinks", query: "hot" })).toBe("2 drinks stalls match “hot”");
    expect(resultSummary(0, { category: "all", query: "surfboards" })).toBe("No stalls match “surfboards”");
    expect(resultSummary(0, { category: "gifts", query: "" })).toBe("No gifts stalls this season");
  });
});
