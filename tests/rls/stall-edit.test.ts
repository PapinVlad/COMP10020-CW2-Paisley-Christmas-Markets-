import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anon, createTestMarket, createTestUser, deleteTestMarkets, deleteTestUsers, PG, service, type TestMarket, type TestUser } from "./helpers";

// "My stall": a trader edits the description and products of their own stall, and nothing else.

let owner: TestUser;
let other: TestUser;
let admin: TestUser;
let market: TestMarket;
let stallId: string;

beforeAll(async () => {
  [owner, other, admin] = await Promise.all([createTestUser(), createTestUser(), createTestUser("admin")]);
  market = await createTestMarket();
  // the test market's stall belongs to nobody; give it to the owner
  const { data, error } = await service()
    .from("stalls")
    .update({ trader_id: owner.id })
    .eq("plot_id", market.occupiedPlot.id)
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  stallId = data.id;
});

afterAll(async () => {
  await deleteTestMarkets();
  await deleteTestUsers();
});

describe("a trader's own stall", () => {
  it("they can change its description and products", async () => {
    const { data, error } = await owner.client
      .from("stalls")
      .update({ description: "Now with mulled apple juice.", products: ["Baubles", "Mulled apple juice"] })
      .eq("id", stallId)
      .select("description, products");
    expect(error).toBeNull();
    expect(data).toEqual([{ description: "Now with mulled apple juice.", products: ["Baubles", "Mulled apple juice"] }]);
  });

  it("they cannot change its name, category, slug or plot (column grants)", async () => {
    for (const change of [{ name: "Renamed" }, { category: "food" }, { slug: "renamed" }, { plot_id: market.freePlots[0].id }]) {
      const { error } = await owner.client.from("stalls").update(change).eq("id", stallId);
      expect(error?.code, JSON.stringify(change)).toBe(PG.insufficientPrivilege);
    }
  });

  it("the database still checks the products list", async () => {
    const { error } = await owner.client.from("stalls").update({ products: [] }).eq("id", stallId);
    expect(error?.code).toBe(PG.checkViolation);
  });

  it("another trader cannot change it", async () => {
    const { data } = await other.client.from("stalls").update({ description: "Hacked" }).eq("id", stallId).select();
    expect(data).toEqual([]);
  });

  it("anon cannot change it", async () => {
    const { error } = await anon().from("stalls").update({ description: "Hacked" }).eq("id", stallId);
    expect(error?.code).toBe(PG.insufficientPrivilege);
  });

  it("an admin can still change its description", async () => {
    const { data } = await admin.client.from("stalls").update({ description: "Checked by the organiser." }).eq("id", stallId).select("description");
    expect(data).toEqual([{ description: "Checked by the organiser." }]);
  });
});
