import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  application,
  createTestMarket,
  createTestUser,
  deleteTestMarkets,
  deleteTestUsers,
  PG,
  service,
  type TestMarket,
  type TestUser,
} from "./helpers";

// approve_application / reject_application: one transaction each, admins only.
// Runs in a throwaway test market.

let alice: TestUser;
let bob: TestUser;
let carol: TestUser;
let admin: TestUser;
let market: TestMarket;

beforeAll(async () => {
  [alice, bob, carol, admin] = await Promise.all([createTestUser(), createTestUser(), createTestUser(), createTestUser("admin")]);
  market = await createTestMarket();
});

afterAll(async () => {
  await deleteTestMarkets();
  await deleteTestUsers();
});

async function apply(user: TestUser, plotId: string, overrides: Record<string, unknown> = {}) {
  const { data, error } = await user.client
    .from("applications")
    .insert(application(market.marketId, plotId, user.id, overrides))
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

const appRow = async (id: string) =>
  (await service().from("applications").select("status, admin_note, decided_by, decided_at").eq("id", id).single()).data!;

describe("only organisers decide", () => {
  let pendingId: string;
  beforeAll(async () => {
    pendingId = await apply(alice, market.freePlots[1].id, { business_name: "Alice's Pending Stall" });
  });

  it("a trader cannot approve or reject, not even their own application", async () => {
    const approve = await alice.client.rpc("approve_application", { application_id: pendingId });
    expect(approve.error?.code).toBe(PG.insufficientPrivilege);
    const reject = await alice.client.rpc("reject_application", { application_id: pendingId, note: "no" });
    expect(reject.error?.code).toBe(PG.insufficientPrivilege);
    expect((await appRow(pendingId)).status).toBe("pending");
  });

  it("a trader cannot read other traders' applications", async () => {
    const { data } = await bob.client.from("applications").select("id").eq("id", pendingId);
    expect(data).toEqual([]);
  });

  it("signed-out visitors cannot call the functions", async () => {
    const { createClient } = await import("@supabase/supabase-js");
    const anonClient = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false },
    });
    const { error } = await anonClient.rpc("approve_application", { application_id: pendingId });
    expect(error).not.toBeNull();
  });

  it("rejecting needs a reason, and records who decided and when", async () => {
    const empty = await admin.client.rpc("reject_application", { application_id: pendingId, note: "   " });
    expect(empty.error?.message).toMatch(/Say why/);

    const { error } = await admin.client.rpc("reject_application", { application_id: pendingId, note: "Too many bakeries this year." });
    expect(error).toBeNull();
    const row = await appRow(pendingId);
    expect(row).toMatchObject({ status: "rejected", admin_note: "Too many bakeries this year.", decided_by: admin.id });
    expect(Date.parse(row.decided_at!)).not.toBeNaN();

    const again = await admin.client.rpc("reject_application", { application_id: pendingId, note: "again" });
    expect(again.error?.message).toMatch(/Only a pending application/);
  });
});

describe("approve_application", () => {
  let plotId: string;
  let winner: string;
  let rival: string;
  let stallId: string;

  beforeAll(async () => {
    plotId = market.freePlots[0].id;
    winner = await apply(bob, plotId, {
      business_name: "Bob’s Glühwein Hütte",
      category: "drinks",
      products: ["Glühwein", "Kinderpunsch"],
      description: "x".repeat(600),
    });
    rival = await apply(carol, plotId, { business_name: "Carol's Cocoa" });
  });

  it("creates the stall from the application", async () => {
    const { data, error } = await admin.client.rpc("approve_application", { application_id: winner, note: "Welcome!" });
    expect(error).toBeNull();
    stallId = data as string;
    const { data: stall } = await service().from("stalls").select("*").eq("id", stallId).single();
    expect(stall).toMatchObject({
      market_id: market.marketId,
      plot_id: plotId,
      trader_id: bob.id,
      name: "Bob’s Glühwein Hütte",
      slug: "bobs-gluhwein-hutte",
      category: "drinks",
      products: ["Glühwein", "Kinderpunsch"],
    });
    // the stall description is limited to 400 characters; the application allows 1000
    expect(stall.description).toHaveLength(400);
  });

  it("marks the plot occupied", async () => {
    const { data } = await service().from("plots").select("status").eq("id", plotId).single();
    expect(data!.status).toBe("occupied");
  });

  it("approves the application with the note, who decided and when", async () => {
    expect(await appRow(winner)).toMatchObject({ status: "approved", admin_note: "Welcome!", decided_by: admin.id });
  });

  it("rejects the other pending applications for that plot, with a note", async () => {
    expect(await appRow(rival)).toMatchObject({
      status: "rejected",
      admin_note: "Another application for this plot was approved.",
      decided_by: admin.id,
    });
  });

  it("running it twice does not create a second stall", async () => {
    const { data, error } = await admin.client.rpc("approve_application", { application_id: winner });
    expect(error).toBeNull();
    expect(data).toBe(stallId);
    const { count } = await service().from("stalls").select("id", { count: "exact", head: true }).eq("plot_id", plotId);
    expect(count).toBe(1);
  });

  it("refuses to approve an application that is no longer pending", async () => {
    const { error } = await admin.client.rpc("approve_application", { application_id: rival });
    expect(error?.message).toMatch(/Only a pending application can be approved/);
  });

  it("keeps slugs unique within the market", async () => {
    const plot = await service()
      .from("plots")
      .insert({ market_id: market.marketId, code: "B1", col: 1, row: 3, status: "free" })
      .select("id")
      .single();
    const twin = await apply(alice, plot.data!.id, { business_name: "Bob's Gluhwein Hutte" });
    const { data } = await admin.client.rpc("approve_application", { application_id: twin });
    const { data: stall } = await service().from("stalls").select("slug").eq("id", data as string).single();
    expect(stall!.slug).toBe("bobs-gluhwein-hutte-2");
  });

  it("refuses when the plot is not free", async () => {
    const plot = await service()
      .from("plots")
      .insert({ market_id: market.marketId, code: "B2", col: 2, row: 3, status: "free" })
      .select("id")
      .single();
    const late = await apply(carol, plot.data!.id);
    await service().from("plots").update({ status: "unavailable" }).eq("id", plot.data!.id);
    const { error } = await admin.client.rpc("approve_application", { application_id: late });
    expect(error?.message).toMatch(/no longer free/);
    expect((await appRow(late)).status).toBe("pending");
  });
});
