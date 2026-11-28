import { describe, expect, it } from "vitest";
import db from "@/mock/db.json";
import { eventRowSchema, faqRowSchema, marketRowSchema, plotRowSchema, stallRowSchema } from "@/lib/data/schemas";
import { createSupabaseSource } from "@/lib/data/supabase-source";
import { joinPlotsWithStalls, toPlot, toStall } from "@/lib/data/types";
import { seedUuid } from "@/scripts/seed-sql.mjs";

// DATA_SOURCE=supabase: the public data layer reads the seeded demo content
// as anon, every row passes the same zod schemas as the mock, and the content
// is the mock content (seed.sql is generated from mock/db.json).

const source = createSupabaseSource();
const schemas = {
  markets: marketRowSchema,
  plots: plotRowSchema,
  stalls: stallRowSchema,
  faqs: faqRowSchema,
  events: eventRowSchema,
} as const;

describe("Supabase data source", () => {
  it.each(Object.keys(schemas) as (keyof typeof schemas)[])("%s: every demo row passes the zod schema", async (table) => {
    for (const mock of db.markets) {
      const rows = table === "markets" ? (await source.rows("markets")).filter((m) => (m as { slug: string }).slug === mock.slug) : await source.rows(table, seedUuid(mock.id));
      const expected = table === "markets" ? 1 : db[table].filter((r) => r.market_id === mock.id).length;
      expect(rows, `${table} of ${mock.slug}`).toHaveLength(expected);
      for (const row of rows) schemas[table].parse(row);
    }
  });

  it("serves the same content as the mock (ids aside)", async () => {
    const [market] = (await source.rows("markets")).filter((m) => (m as { slug: string }).slug === "paisley");
    const parsed = marketRowSchema.parse(market);
    const mock = marketRowSchema.parse(db.markets.find((m) => m.slug === "paisley"));
    expect({ ...parsed, id: "" }).toEqual({ ...mock, id: "" });
  });

  it.each(db.markets.map((m) => m.slug))("%s: plots and stalls join into a consistent map", async (slug) => {
    const id = seedUuid(db.markets.find((m) => m.slug === slug)!.id);
    const plots = (await source.rows("plots", id)).map((r) => toPlot(plotRowSchema.parse(r)));
    const stalls = (await source.rows("stalls", id)).map((r) => toStall(stallRowSchema.parse(r)));
    expect(() => joinPlotsWithStalls(plots, stalls)).not.toThrow();
  });
});

describe("plotsWithStalls: one snapshot from the real database", () => {
  it.each(db.markets.map((m) => m.slug))("%s: plots with embedded stalls match the mock and join cleanly", async (slug) => {
    const mock = db.markets.find((m) => m.slug === slug)!;
    const { plots, stalls } = await source.plotsWithStalls(seedUuid(mock.id));
    expect(plots).toHaveLength(db.plots.filter((p) => p.market_id === mock.id).length);
    expect(stalls).toHaveLength(db.stalls.filter((s) => s.market_id === mock.id).length);
    expect(() =>
      joinPlotsWithStalls(
        plots.map((r) => toPlot(plotRowSchema.parse(r))),
        stalls.map((r) => toStall(stallRowSchema.parse(r))),
      ),
    ).not.toThrow();
  });
});
