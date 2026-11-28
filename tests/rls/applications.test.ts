import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  anon,
  application,
  createTestMarket,
  createTestUser,
  deleteTestMarkets,
  deleteTestUsers,
  PG,
  type TestMarket,
  type TestUser,
} from "./helpers";

// applications: a trader applies for a free plot, reads and withdraws their
// own; an admin reads and decides all. Runs in a throwaway test market.

let alice: TestUser; // trader
let bob: TestUser; // another trader
let admin: TestUser;
let market: TestMarket;
let aliceAppId: string;

beforeAll(async () => {
  [alice, bob, admin] = await Promise.all([createTestUser(), createTestUser(), createTestUser("admin")]);
  market = await createTestMarket();
});

afterAll(async () => {
  await deleteTestMarkets();
  await deleteTestUsers();
});

const forAlice = (overrides: Record<string, unknown> = {}) =>
  application(market.marketId, market.freePlots[0].id, alice.id, overrides);

describe("anon", () => {
  it("cannot read or insert applications at all", async () => {
    const read = await anon().from("applications").select("id");
    expect(read.error?.code).toBe(PG.insufficientPrivilege);
    const insert = await anon().from("applications").insert(forAlice());
    expect(insert.error?.code).toBe(PG.insufficientPrivilege);
  });
});

describe("a trader applying", () => {
  it("can apply for a free plot as themselves; the application starts pending", async () => {
    const { data, error } = await alice.client.from("applications").insert(forAlice()).select("id, status").single();
    expect(error).toBeNull();
    expect(data!.status).toBe("pending");
    aliceAppId = data!.id;
  });

  it("cannot apply twice for the same plot while the first is pending", async () => {
    const { error } = await alice.client.from("applications").insert(forAlice());
    expect(error?.code).toBe(PG.uniqueViolation);
  });

  it("cannot apply in someone else's name", async () => {
    const { error } = await bob.client.from("applications").insert(forAlice());
    expect(error?.code).toBe(PG.insufficientPrivilege);
  });

  it("cannot apply for an occupied plot", async () => {
    const { error } = await bob.client
      .from("applications")
      .insert(application(market.marketId, market.occupiedPlot.id, bob.id));
    expect(error?.code).toBe(PG.insufficientPrivilege);
  });

  it("cannot create an application that is already approved or carries a decision", async () => {
    const plot = market.freePlots[1].id;
    for (const overrides of [
      { status: "approved", decided_at: new Date().toISOString() },
      { admin_note: "self-approved" },
      { decided_by: bob.id },
    ]) {
      const { error } = await bob.client.from("applications").insert(application(market.marketId, plot, bob.id, overrides));
      expect(error, JSON.stringify(overrides)).not.toBeNull();
    }
  });

  it("is stopped by the database when the client is bypassed with bad data", async () => {
    const plot = market.freePlots[1].id;
    for (const overrides of [
      { email: "not-an-email" },
      { phone: "call me" },
      { business_name: "   " },
      { category: "weapons" },
      { products: [] },
      { products: ["x".repeat(61)] },
      { description: "x".repeat(1001) },
    ]) {
      const { error } = await bob.client.from("applications").insert(application(market.marketId, plot, bob.id, overrides));
      expect(error?.code, JSON.stringify(overrides).slice(0, 60)).toBe(PG.checkViolation);
    }
  });
});

describe("a trader reading and withdrawing", () => {
  it("sees only their own applications", async () => {
    const mine = await alice.client.from("applications").select("id");
    expect(mine.data?.map((a) => a.id)).toEqual([aliceAppId]);
    const theirs = await bob.client.from("applications").select("id").eq("id", aliceAppId);
    expect(theirs.data).toEqual([]);
  });

  it("cannot withdraw someone else's application", async () => {
    const { data, error } = await bob.client
      .from("applications")
      .update({ status: "withdrawn" })
      .eq("id", aliceAppId)
      .select();
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  it("cannot approve their own application", async () => {
    const { error } = await alice.client
      .from("applications")
      .update({ status: "approved", decided_at: new Date().toISOString() })
      .eq("id", aliceAppId);
    expect(error?.code).toBe(PG.insufficientPrivilege);
  });

  it("cannot rewrite their answers (only decision columns are updatable)", async () => {
    const { error } = await alice.client.from("applications").update({ business_name: "Changed" }).eq("id", aliceAppId);
    expect(error?.code).toBe(PG.insufficientPrivilege);
  });

  it("cannot delete an application", async () => {
    const { data } = await alice.client.from("applications").delete().eq("id", aliceAppId).select();
    expect(data).toEqual([]);
  });

  it("can withdraw their own pending application, and only once", async () => {
    const withdraw = await alice.client
      .from("applications")
      .update({ status: "withdrawn" })
      .eq("id", aliceAppId)
      .select("status");
    expect(withdraw.error).toBeNull();
    expect(withdraw.data).toEqual([{ status: "withdrawn" }]);

    const reopen = await alice.client
      .from("applications")
      .update({ status: "pending" })
      .eq("id", aliceAppId)
      .select();
    expect(reopen.data).toEqual([]);
  });
});

describe("an admin", () => {
  let bobAppId: string;

  beforeAll(async () => {
    const { data, error } = await bob.client
      .from("applications")
      .insert(application(market.marketId, market.freePlots[1].id, bob.id))
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    bobAppId = data.id;
  });

  it("reads every trader's applications", async () => {
    const { data } = await admin.client.from("applications").select("id").eq("market_id", market.marketId);
    expect(data?.map((a) => a.id).sort()).toEqual([aliceAppId, bobAppId].sort());
  });

  it("cannot record a decision without a decision time", async () => {
    const { error } = await admin.client.from("applications").update({ status: "rejected" }).eq("id", bobAppId);
    expect(error?.code).toBe(PG.checkViolation);
  });

  it("rejects an application with a note", async () => {
    const { data, error } = await admin.client
      .from("applications")
      .update({ status: "rejected", admin_note: "RLS test: plot reserved", decided_at: new Date().toISOString(), decided_by: admin.id })
      .eq("id", bobAppId)
      .select("status, admin_note, decided_by")
      .single();
    expect(error).toBeNull();
    expect(data).toEqual({ status: "rejected", admin_note: "RLS test: plot reserved", decided_by: admin.id });
  });

  it("the trader sees the decision on their own application", async () => {
    const { data } = await bob.client.from("applications").select("status, admin_note").eq("id", bobAppId).single();
    expect(data).toEqual({ status: "rejected", admin_note: "RLS test: plot reserved" });
  });

  it("can delete an application", async () => {
    const { data } = await admin.client.from("applications").delete().eq("id", bobAppId).select("id");
    expect(data).toEqual([{ id: bobAppId }]);
  });
});

describe("the database and the form agree (lib/applications/schema.ts)", () => {
  // Every value the form accepts at its limits must be accepted by the
  // database too, and one step past the limit refused: the two rule sets mirror each other.
  async function tryInsert(overrides: Record<string, unknown>) {
    const { data, error } = await bob.client
      .from("applications")
      .insert(application(market.marketId, market.freePlots[1].id, bob.id, overrides))
      .select("id")
      .maybeSingle();
    if (data) await admin.client.from("applications").delete().eq("id", data.id);
    return error;
  }

  it.each(["0141 496 0000", "(0141) 496 0000", "+44 7700 900123", "07700-900123", "0141496"])(
    "accepts the phone number %s",
    async (phone) => {
      expect(await tryInsert({ phone })).toBeNull();
    },
  );

  it("accepts every field at its maximum", async () => {
    const error = await tryInsert({
      business_name: "x".repeat(80),
      contact_name: "x".repeat(80),
      products: Array.from({ length: 12 }, (_, i) => `${i}`.padEnd(60, "x")),
      description: "x".repeat(1000),
    });
    expect(error).toBeNull();
  });

  it.each([
    { business_name: "x".repeat(81) },
    { contact_name: "x".repeat(81) },
    { products: Array.from({ length: 13 }, (_, i) => `Product ${i}`) },
    { phone: "12345" },
  ])("refuses one step past the limit: %j", async (overrides) => {
    expect((await tryInsert(overrides))?.code).toBe(PG.checkViolation);
  });
});
