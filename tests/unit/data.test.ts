// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import db from "@/mock/db.json";
import { createMockSource } from "@/lib/data/mock-source";
import {
  eventRowSchema,
  faqRowSchema,
  marketRowSchema,
  plotRowSchema,
  stallRowSchema,
} from "@/lib/data/schemas";
import { parseDataSourceName } from "@/lib/data/source";
import { createSupabaseSource } from "@/lib/data/supabase-source";
import type { SupabaseClient } from "@supabase/supabase-js";
import { joinPlotsWithStalls, toMarket, toPlot, toStall, type Plot, type Stall } from "@/lib/data/types";
import { formatDateRange } from "@/lib/markets/format";
import { contrastRatio } from "@/lib/theme/contrast";
import { contrastPairs, palette } from "@/lib/theme/palette";

const markets = db.markets.map((m) => marketRowSchema.parse(m));

describe("mock/db.json", () => {
  it("every row matches its table schema", () => {
    for (const row of db.plots) plotRowSchema.parse(row);
    for (const row of db.stalls) stallRowSchema.parse(row);
    for (const row of db.faqs) faqRowSchema.parse(row);
    for (const row of db.events) eventRowSchema.parse(row);
  });

  it("has unique ids in every collection and only known market ids", () => {
    const marketIds = new Set(markets.map((m) => m.id));
    for (const rows of [db.markets, db.plots, db.stalls, db.faqs, db.events]) {
      const ids = rows.map((r) => r.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
    for (const rows of [db.plots, db.stalls, db.faqs, db.events]) {
      for (const row of rows) expect(marketIds.has(row.market_id)).toBe(true);
    }
  });

  it.each(markets.map((m) => [m.slug, m] as const))("%s: plots fit the map, codes and slugs are unique, stalls match plots", (_slug, market) => {
    const plots = db.plots.filter((p) => p.market_id === market.id).map((p) => toPlot(plotRowSchema.parse(p)));
    const stalls = db.stalls.filter((s) => s.market_id === market.id).map((s) => toStall(stallRowSchema.parse(s)));
    for (const p of plots) {
      expect(p.col + p.width).toBeLessThanOrEqual(market.map_cols);
      expect(p.row + p.height).toBeLessThanOrEqual(market.map_rows);
    }
    expect(new Set(plots.map((p) => p.code)).size).toBe(plots.length);
    expect(new Set(stalls.map((s) => s.slug)).size).toBe(stalls.length);
    expect(() => joinPlotsWithStalls(plots, stalls)).not.toThrow();
  });

  it("Paisley matches the brief: about 24 plots, about 14 occupied", () => {
    const paisley = markets.find((m) => m.slug === "paisley")!;
    const plots = db.plots.filter((p) => p.market_id === paisley.id);
    expect(plots).toHaveLength(24);
    expect(plots.filter((p) => p.status === "occupied")).toHaveLength(14);
  });

  it("has a second market to prove the generic pattern", () => {
    expect(markets.map((m) => m.slug)).toEqual(expect.arrayContaining(["paisley", "winter-lights"]));
  });

  it.each(markets.map((m) => [m.slug, m] as const))("%s: its theme still passes every WCAG contrast pair", (_slug, market) => {
    const colours: Record<string, string> = Object.fromEntries(palette.map((c) => [c.token, c.hex]));
    Object.assign(colours, market.theme.palette);
    for (const pair of contrastPairs) {
      const ratio = contrastRatio(colours[pair.fg], colours[pair.bg]);
      expect(ratio, `${pair.use}: ${pair.fg} on ${pair.bg}`).toBeGreaterThanOrEqual(pair.min);
    }
  });
});

describe("row schemas reject bad data", () => {
  const market = db.markets[0];

  it("rejects a reserved or malformed slug", () => {
    expect(marketRowSchema.safeParse({ ...market, slug: "admin" }).success).toBe(false);
    expect(marketRowSchema.safeParse({ ...market, slug: "Paisley Market" }).success).toBe(false);
  });

  it("rejects a market that ends before it starts", () => {
    expect(marketRowSchema.safeParse({ ...market, starts_on: "2026-12-24", ends_on: "2026-12-01" }).success).toBe(false);
  });

  it("rejects opening hours that close before they open, or are not HH:MM", () => {
    const hours = (mon: unknown) => ({ ...market, opening_hours: { ...market.opening_hours, weekly: { ...market.opening_hours.weekly, mon } } });
    expect(marketRowSchema.safeParse(hours([{ opens: "20:00", closes: "12:00" }])).success).toBe(false);
    expect(marketRowSchema.safeParse(hours([{ opens: "9am", closes: "12:00" }])).success).toBe(false);
    expect(marketRowSchema.safeParse(hours([])).success).toBe(true); // closed all day is fine
  });

  it("rejects an unknown palette token or a non-hex colour in the theme", () => {
    const theme = (p: unknown) => ({ ...market, theme: { ...market.theme, palette: p } });
    expect(marketRowSchema.safeParse(theme({ "neon-500": "#ff00ff" })).success).toBe(false);
    expect(marketRowSchema.safeParse(theme({ "gold-500": "gold" })).success).toBe(false);
  });

  it("rejects a stall with an unknown category or no products", () => {
    const stall = db.stalls[0];
    expect(stallRowSchema.safeParse({ ...stall, category: "weapons" }).success).toBe(false);
    expect(stallRowSchema.safeParse({ ...stall, products: [] }).success).toBe(false);
  });

  it("rejects a badly formed plot code or status", () => {
    const plot = db.plots[0];
    expect(plotRowSchema.safeParse({ ...plot, code: "a7" }).success).toBe(false);
    expect(plotRowSchema.safeParse({ ...plot, status: "reserved" }).success).toBe(false);
  });
});

describe("mapping rows to domain types", () => {
  it("maps a market to camelCase and splits About into paragraphs", () => {
    const m = toMarket(markets[0]);
    expect(m.heroTitle).toBe(markets[0].hero_title);
    expect(m.map).toEqual({ cols: markets[0].map_cols, rows: markets[0].map_rows });
    expect(m.about.length).toBe(2);
    expect(m.about.every((p) => p.length > 0 && !p.includes("\n\n"))).toBe(true);
  });

  const plot = (id: string, code: string, status: Plot["status"], row = 0, col = 0): Plot => ({
    id, marketId: "m", code, col, row, width: 1, height: 1, status,
  });
  const stall = (plotId: string): Stall => ({
    id: `s-${plotId}`, marketId: "m", plotId, slug: `s-${plotId}`, name: "S", category: "food",
    description: "", products: ["x"], imagePath: null,
  });

  it("joins plots with their stalls in reading order", () => {
    const joined = joinPlotsWithStalls(
      [plot("p2", "B1", "free", 1, 0), plot("p1", "A1", "occupied", 0, 0)],
      [stall("p1")],
    );
    expect(joined.map((p) => p.code)).toEqual(["A1", "B1"]);
    expect(joined[0].stall?.plotId).toBe("p1");
    expect(joined[1].stall).toBeNull();
  });

  it("fails loudly on inconsistent data", () => {
    expect(() => joinPlotsWithStalls([plot("p1", "A1", "occupied")], [])).toThrow(/occupied but has no stall/);
    expect(() => joinPlotsWithStalls([plot("p1", "A1", "free")], [stall("p1")])).toThrow(/has a stall but is free/);
    expect(() => joinPlotsWithStalls([plot("p1", "A1", "occupied")], [stall("p1"), { ...stall("p1"), id: "x" }])).toThrow(/more than one stall/);
    expect(() => joinPlotsWithStalls([], [stall("ghost")])).toThrow(/unknown plot/);
  });
});

describe("mock source", () => {
  afterEach(() => vi.unstubAllGlobals());
  const paisleyId = "mkt-paisley";

  it("reads the bundled db.json and filters by market when no server is set", async () => {
    const rows = (await createMockSource("").rows("stalls", paisleyId)) as { market_id: string }[];
    expect(rows.length).toBe(14);
    expect(rows.every((r) => r.market_id === paisleyId)).toBe(true);
  });

  it("asks the mock server over HTTP when MOCK_API_URL is set, and still filters", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify(db.stalls), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const rows = (await createMockSource("http://localhost:3001").rows("stalls", paisleyId)) as { market_id: string }[];
    expect(String((fetchMock.mock.calls[0] as unknown[])[0])).toBe("http://localhost:3001/stalls?market_id=mkt-paisley");
    expect(rows.length).toBe(14);
  });

  it("reports a failing mock server clearly", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 500 })));
    await expect(createMockSource("http://localhost:3001").rows("faqs")).rejects.toThrow(/answered 500/);
  });
});

describe("DATA_SOURCE", () => {
  it("defaults to mock and accepts supabase", () => {
    expect(parseDataSourceName(undefined)).toBe("mock");
    expect(parseDataSourceName("")).toBe("mock");
    expect(parseDataSourceName("supabase")).toBe("supabase");
  });

  it("rejects anything else", () => {
    expect(() => parseDataSourceName("mongo")).toThrow(/mock" or "supabase/);
  });
});

describe("formatDateRange", () => {
  it.each([
    ["2026-12-04", "2026-12-20", "4 to 20 December 2026"],
    ["2026-11-28", "2026-12-23", "28 November to 23 December 2026"],
    ["2026-12-28", "2027-01-03", "28 December 2026 to 3 January 2027"],
    ["2026-12-05", "2026-12-05", "5 December 2026"],
  ])("%s → %s", (a, b, expected) => {
    expect(formatDateRange(a, b)).toBe(expected);
  });
});

describe("createSupabaseSource", () => {
  function fakeClient(result: { data: unknown[] | null; error: { message: string } | null }) {
    const calls: { table?: string; select?: string; eq: [string, string][] } = { eq: [] };
    const query = {
      eq(column: string, value: string) {
        calls.eq.push([column, value]);
        return query;
      },
      then(resolve: (r: typeof result) => unknown) {
        return Promise.resolve(result).then(resolve);
      },
    };
    const client = {
      from(table: string) {
        calls.table = table;
        return {
          select(columns: string) {
            calls.select = columns;
            return query;
          },
        };
      },
    };
    return { client: client as unknown as SupabaseClient, calls };
  }

  it("reads a whole table, or only one market's rows", async () => {
    const all = fakeClient({ data: [{ id: "a" }], error: null });
    expect(await createSupabaseSource(() => all.client).rows("markets")).toEqual([{ id: "a" }]);
    expect(all.calls).toEqual({ table: "markets", select: "*", eq: [] });

    const one = fakeClient({ data: [], error: null });
    await createSupabaseSource(() => one.client).rows("stalls", "m-1");
    expect(one.calls).toEqual({ table: "stalls", select: "*", eq: [["market_id", "m-1"]] });
  });

  it("turns a Supabase error into a readable exception", async () => {
    const failing = fakeClient({ data: null, error: { message: "permission denied for table stalls" } });
    await expect(createSupabaseSource(() => failing.client).rows("stalls")).rejects.toThrow(
      /could not read stalls: permission denied/,
    );
  });
});

describe("plots and stalls are read in one snapshot (bug: two reads could straddle an approval)", () => {
  it("the Supabase source reads a market's plots with their stalls in a single request", async () => {
    const tables: string[] = [];
    const selects: string[] = [];
    const rows = [
      { id: "p1", market_id: "m", code: "A1", status: "occupied", stalls: { id: "s1", plot_id: "p1", market_id: "m" } },
      { id: "p2", market_id: "m", code: "A2", status: "free", stalls: null },
      { id: "p3", market_id: "m", code: "A3", status: "occupied", stalls: [{ id: "s3", plot_id: "p3", market_id: "m" }] },
    ];
    const query = {
      eq() {
        return query;
      },
      then(resolve: (r: { data: unknown[]; error: null }) => unknown) {
        return Promise.resolve({ data: rows, error: null }).then(resolve);
      },
    };
    const client = {
      from(table: string) {
        tables.push(table);
        return {
          select(columns: string) {
            selects.push(columns);
            return query;
          },
        };
      },
    } as unknown as SupabaseClient;

    const result = await createSupabaseSource(() => client).plotsWithStalls("m");
    expect(tables).toEqual(["plots"]);
    expect(selects[0]).toContain("stalls(");
    expect(result.plots.map((p) => (p as { id: string }).id)).toEqual(["p1", "p2", "p3"]);
    expect(result.plots.every((p) => !("stalls" in (p as object)))).toBe(true);
    expect(result.stalls.map((s) => (s as { id: string }).id)).toEqual(["s1", "s3"]);
  });

  it("the mock source gives the same shape", async () => {
    const paisley = db.markets.find((m) => m.slug === "paisley")!;
    const result = await createMockSource().plotsWithStalls(paisley.id);
    expect(result.plots).toHaveLength(24);
    expect(result.stalls).toHaveLength(14);
  });
});
