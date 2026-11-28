import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

// Live map (Supabase Realtime): a stall added while a visitor has the map open
// appears without a reload, and disappears again when it is removed.
// Runs on a throwaway market.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
test.skip(!url || !secret, "needs the Supabase keys in .env.local");

let admin: SupabaseClient;
const world = { marketId: "", slug: "", plotId: "" };

test.beforeAll(async () => {
  admin = createClient(url!, secret!, { auth: { persistSession: false } });
  const { data: template } = await admin.from("markets").select("*").eq("slug", "paisley").single();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _id, created_at: _c, ...row } = template!;
  world.slug = `e2e-${randomUUID().slice(0, 8)}`;
  const { data: market } = await admin.from("markets").insert({ ...row, slug: world.slug, name: "E2E Live Market" }).select("id").single();
  world.marketId = market!.id;
  const { data: plot } = await admin.from("plots").insert({ market_id: market!.id, code: "A1", col: 1, row: 2, status: "free" }).select("id").single();
  world.plotId = plot!.id;
});

test.afterAll(async () => {
  if (world.marketId) await admin.from("markets").delete().eq("id", world.marketId);
});

test("the map updates live when a plot is taken and freed", async ({ page }) => {
  await page.goto(`/${world.slug}`);
  const freePlot = page.getByRole("button", { name: "Plot A1: free, available to traders" });
  await expect(freePlot).toBeVisible();
  // wait until the page's Realtime channel is subscribed
  await expect(page.locator('[data-live="on"]')).toBeAttached({ timeout: 15_000 });

  // An organiser elsewhere approves an application: the stall is inserted and the plot taken.
  await admin.from("stalls").insert({
    market_id: world.marketId,
    plot_id: world.plotId,
    slug: "e2e-live-bakery",
    name: "E2E Live Bakery",
    category: "food",
    products: ["Stollen"],
  });
  await admin.from("plots").update({ status: "occupied" }).eq("id", world.plotId);

  await expect(page.getByRole("button", { name: "Plot A1: food, E2E Live Bakery" })).toBeVisible({ timeout: 15_000 });
  await expect(page.locator("[aria-live=polite]").filter({ hasText: "New on the map: E2E Live Bakery, plot A1." })).toBeAttached();

  // The stall is removed (the trader deleted their account): the plot is free again, still without a reload.
  await admin.from("stalls").delete().eq("plot_id", world.plotId);
  await expect(freePlot).toBeVisible({ timeout: 15_000 });
});
