// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import db from "@/mock/db.json";
import { buildSeedSql, seedUuid, sqlString, sqlValue } from "@/scripts/seed-sql.mjs";

const uuidV5Shape = /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("seedUuid", () => {
  it("is stable and UUID-shaped", () => {
    expect(seedUuid("mkt-paisley")).toBe(seedUuid("mkt-paisley"));
    expect(seedUuid("mkt-paisley")).toMatch(uuidV5Shape);
  });

  it("gives every mock id its own UUID", () => {
    const ids = Object.values(db).flatMap((rows) => rows.map((r: { id: string }) => r.id));
    const uuids = new Set(ids.map(seedUuid));
    expect(uuids.size).toBe(ids.length);
  });
});

describe("sqlString / sqlValue", () => {
  it("doubles single quotes and leaves backslashes alone", () => {
    expect(sqlString("Hans’s 'Glühwein'")).toBe("'Hans’s ''Glühwein'''");
    expect(sqlString("a\\b")).toBe("'a\\b'");
  });

  it("writes products as text[] and other arrays and objects as jsonb", () => {
    expect(sqlValue("products", ["Stollen", "Lebkuchen's"])).toBe("array['Stollen', 'Lebkuchen''s']::text[]");
    expect(sqlValue("highlights", [{ title: "It's free" }])).toBe(`'[{"title":"It''s free"}]'::jsonb`);
    expect(sqlValue("theme", { palette: {} })).toBe(`'{"palette":{}}'::jsonb`);
  });

  it("writes numbers, booleans and null as SQL literals", () => {
    expect(sqlValue("col", 3)).toBe("3");
    expect(sqlValue("featured", false)).toBe("false");
    expect(sqlValue("trader_id", null)).toBe("null");
    expect(() => sqlValue("col", Number.NaN)).toThrow(/finite/);
  });
});

describe("buildSeedSql", () => {
  const sql = buildSeedSql(db);

  it("is one transaction that upserts every table in foreign-key order", () => {
    expect(sql).toMatch(/^begin;$/m);
    expect(sql.trimEnd().endsWith("commit;")).toBe(true);
    const order = ["markets", "plots", "stalls", "faqs", "events"].map((t) => sql.indexOf(`insert into public.${t} `));
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(sql.match(/on conflict \(id\) do update set/g)).toHaveLength(5);
  });

  it("maps foreign keys to the same UUIDs as the rows they point to", () => {
    const plot = db.plots[0];
    expect(sql).toContain(`('${seedUuid(plot.id)}', '${seedUuid(plot.market_id)}', '${plot.code}'`);
  });

  it("quotes the row column and never touches user tables", () => {
    expect(sql).toContain('"row" = excluded."row"');
    expect(sql).not.toMatch(/public\.(profiles|applications|consents)/);
  });

  it("supabase/seed.sql is up to date with mock/db.json (run npm run db:seed:build)", () => {
    const onDisk = readFileSync(new URL("../../supabase/seed.sql", import.meta.url), "utf8").replaceAll("\r\n", "\n");
    expect(onDisk).toBe(sql);
  });

  it("rejects rows with mismatched columns", () => {
    const bad = { ...db, faqs: [db.faqs[0], { ...db.faqs[1], extra: 1 }] };
    expect(() => buildSeedSql(bad)).toThrow(/same columns/);
  });
});
