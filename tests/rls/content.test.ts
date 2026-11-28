import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  anon,
  createTestMarket,
  createTestUser,
  deleteTestMarkets,
  deleteTestUsers,
  PG,
  service,
  type TestUser,
} from "./helpers";

// Public market content: markets, plots, stalls, faqs, events.
// Anyone reads; only admins write. Writes go to a throwaway test market (never
// to the live demo markets), which afterAll deletes with everything in it.

let trader: TestUser;
let admin: TestUser;
let marketId: string;

beforeAll(async () => {
  [trader, admin] = await Promise.all([createTestUser("trader"), createTestUser("admin")]);
  ({ marketId } = await createTestMarket());
  const seeded = await service().from("faqs").insert(faq({ question: "Seeded by the RLS tests?" }));
  if (seeded.error) throw new Error(seeded.error.message);
});

afterAll(async () => {
  await deleteTestMarkets();
  await deleteTestUsers();
});

const faq = (overrides = {}) => ({
  market_id: marketId,
  audience: "visitor",
  question: "RLS test question?",
  answer: "Created by the RLS test suite and deleted afterwards.",
  sort_order: 999,
  ...overrides,
});

describe.each(["markets", "plots", "stalls", "faqs", "events"])("%s: read access", (table) => {
  it("anon can read", async () => {
    const { data, error } = await anon().from(table).select("id").limit(1);
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  it("a trader can read", async () => {
    const { data, error } = await trader.client.from(table).select("id").limit(1);
    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });
});

describe("content writes", () => {
  it("anon cannot insert, update or delete (no privileges at all)", async () => {
    const insert = await anon().from("faqs").insert(faq());
    expect(insert.error?.code).toBe(PG.insufficientPrivilege);
    const update = await anon().from("markets").update({ tagline: "hacked" }).eq("id", marketId);
    expect(update.error?.code).toBe(PG.insufficientPrivilege);
    const del = await anon().from("stalls").delete().eq("market_id", marketId);
    expect(del.error?.code).toBe(PG.insufficientPrivilege);
  });

  it("a trader cannot insert content (RLS rejects the row)", async () => {
    const { error } = await trader.client.from("faqs").insert(faq());
    expect(error?.code).toBe(PG.insufficientPrivilege);
    const event = await trader.client.from("events").insert({
      market_id: marketId,
      title: "Not allowed",
      starts_at: "2026-12-10T18:00:00Z",
      ends_at: "2026-12-10T19:00:00Z",
    });
    expect(event.error?.code).toBe(PG.insufficientPrivilege);
  });

  it("a trader's update or delete touches no rows", async () => {
    const update = await trader.client.from("markets").update({ tagline: "hacked" }).eq("id", marketId).select();
    expect(update.error).toBeNull();
    expect(update.data).toEqual([]);
    const del = await trader.client.from("faqs").delete().eq("market_id", marketId).select();
    expect(del.error).toBeNull();
    expect(del.data).toEqual([]);
    const { count } = await anon().from("faqs").select("id", { count: "exact", head: true }).eq("market_id", marketId);
    expect(count).toBeGreaterThan(0);
  });

  it("an admin can add, edit and delete an FAQ", async () => {
    const insert = await admin.client.from("faqs").insert(faq()).select("id").single();
    expect(insert.error).toBeNull();

    const update = await admin.client.from("faqs").update({ featured: true }).eq("id", insert.data!.id).select("featured");
    expect(update.data).toEqual([{ featured: true }]);

    const del = await admin.client.from("faqs").delete().eq("id", insert.data!.id).select("id");
    expect(del.data).toHaveLength(1);
  });

  it("an admin can add and remove an event", async () => {
    const insert = await admin.client
      .from("events")
      .insert({ market_id: marketId, title: "RLS test event", starts_at: "2026-12-10T18:00:00Z", ends_at: "2026-12-10T19:00:00Z" })
      .select("id")
      .single();
    expect(insert.error).toBeNull();
    const del = await admin.client.from("events").delete().eq("id", insert.data!.id).select("id");
    expect(del.data).toHaveLength(1);
  });

  it("an admin can edit a market, and anon sees the change", async () => {
    const { data: before } = await anon().from("markets").select("tagline").eq("id", marketId).single();
    const marker = `${before!.tagline.slice(0, 120)} (rls)`;
    const update = await admin.client.from("markets").update({ tagline: marker }).eq("id", marketId).select("tagline");
    expect(update.data).toEqual([{ tagline: marker }]);
    const { data: seen } = await anon().from("markets").select("tagline").eq("id", marketId).single();
    expect(seen!.tagline).toBe(marker);
    await admin.client.from("markets").update({ tagline: before!.tagline }).eq("id", marketId);
  });

  it("an admin can add a plot and a stall on it", async () => {
    const plot = await admin.client
      .from("plots")
      .insert({ market_id: marketId, code: "Z9", col: 0, row: 0, status: "occupied" })
      .select("id")
      .single();
    expect(plot.error).toBeNull();

    const stall = await admin.client
      .from("stalls")
      .insert({
        market_id: marketId,
        plot_id: plot.data!.id,
        slug: "rls-admin-stall",
        name: "RLS Test Stall",
        category: "gifts",
        products: ["Test"],
      })
      .select("id")
      .single();
    expect(stall.error).toBeNull();
  });
});

describe("constraints hold even for an admin", () => {
  it("rejects a reserved market slug", async () => {
    const { error } = await admin.client.from("markets").update({ slug: "admin" }).eq("id", marketId);
    expect(error?.code).toBe(PG.checkViolation);
  });

  it("rejects a market that ends before it starts", async () => {
    const { error } = await admin.client.from("markets").update({ ends_on: "2020-01-01" }).eq("id", marketId);
    expect(error?.code).toBe(PG.checkViolation);
  });

  it("rejects a bad plot code and a duplicate code in the same market", async () => {
    const bad = await admin.client.from("plots").insert({ market_id: marketId, code: "a1", col: 0, row: 0 });
    expect(bad.error?.code).toBe(PG.checkViolation);
    const dup = await admin.client.from("plots").insert({ market_id: marketId, code: "A1", col: 0, row: 0 });
    expect(dup.error?.code).toBe(PG.uniqueViolation);
  });

  it("rejects a stall with no products, a blank product or an unknown category", async () => {
    const plot = await admin.client
      .from("plots")
      .insert({ market_id: marketId, code: "Z8", col: 0, row: 0 })
      .select("id")
      .single();
    const base = { market_id: marketId, plot_id: plot.data!.id, slug: "rls-bad", name: "Bad", category: "food" };
    for (const bad of [{ products: [] }, { products: ["ok", "  "] }, { products: ["ok"], category: "weapons" }]) {
      const { error } = await admin.client.from("stalls").insert({ ...base, ...bad });
      expect(error?.code, JSON.stringify(bad)).toBe(PG.checkViolation);
    }
  });

  it("rejects a stall that points at a plot of another market", async () => {
    const other = await createTestMarket();
    const { error } = await admin.client.from("stalls").insert({
      market_id: marketId,
      plot_id: other.freePlots[0].id,
      slug: "rls-cross-market",
      name: "Cross",
      category: "food",
      products: ["x"],
    });
    expect(error?.code).toBe(PG.foreignKeyViolation);
  });

  it("rejects an event that ends before it starts", async () => {
    const { error } = await admin.client
      .from("events")
      .insert({ market_id: marketId, title: "Backwards", starts_at: "2026-12-10T19:00:00Z", ends_at: "2026-12-10T18:00:00Z" });
    expect(error?.code).toBe(PG.checkViolation);
  });
});
