import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "./helpers/axe";

// My stall (Should): an approved trader edits description and products; visitors see it at once.
// Runs on a throwaway market with a throwaway trader.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
test.skip(!url || !secret, "needs the Supabase keys in .env.local");

let admin: SupabaseClient;
const world = { marketId: "", slug: "", userId: "", email: "", password: "" };

test.beforeAll(async () => {
  admin = createClient(url!, secret!, { auth: { persistSession: false } });
  const { data: template } = await admin.from("markets").select("*").eq("slug", "paisley").single();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _id, created_at: _c, ...row } = template!;
  world.slug = `e2e-${randomUUID().slice(0, 8)}`;
  const { data: market } = await admin.from("markets").insert({ ...row, slug: world.slug, name: "E2E Stall Market" }).select("id").single();
  world.marketId = market!.id;
  const { data: plot } = await admin.from("plots").insert({ market_id: market!.id, code: "A1", col: 1, row: 2, status: "occupied" }).select("id").single();
  world.email = `e2e-stall-${randomUUID().slice(0, 8)}@example.com`;
  world.password = `E2e-${randomUUID()}`;
  const { data: user } = await admin.auth.admin.createUser({
    email: world.email,
    password: world.password,
    email_confirm: true,
    user_metadata: { consents: { privacy_policy: true, marketing: false } },
  });
  world.userId = user.user!.id;
  await admin.from("stalls").insert({
    market_id: market!.id,
    plot_id: plot!.id,
    trader_id: world.userId,
    slug: "e2e-chestnut-cart",
    name: "E2E Chestnut Cart",
    category: "food",
    description: "Roast chestnuts.",
    products: ["Chestnuts"],
  });
});

test.afterAll(async () => {
  if (world.marketId) await admin.from("markets").delete().eq("id", world.marketId);
  if (world.userId) await admin.auth.admin.deleteUser(world.userId);
});

test("an approved trader updates their stall, and its public page shows it", async ({ page }) => {
  await page.goto("/login?next=%2Ftrader%2Fstall");
  const form = page.locator("#sign-in-form");
  await form.getByLabel("Email").fill(world.email);
  await form.getByLabel("Password", { exact: true }).fill(world.password);
  await form.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/trader\/stall$/);
  await expect(page.getByRole("heading", { level: 2, name: "E2E Chestnut Cart" })).toBeVisible();

  // invalid: no products
  await page.getByLabel(/^Products/).fill("\n");
  await page.getByRole("button", { name: "Save my stall" }).click();
  await expect(page.getByText("List at least one product")).toBeVisible();

  await page.getByLabel(/^About your stall/).fill("Roast chestnuts and hot cocoa, by the bandstand.");
  await page.getByLabel(/^Products/).fill("Chestnuts\nHot cocoa");
  await page.getByRole("button", { name: "Save my stall" }).click();
  await expect(page.locator("main").getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await page.screenshot({ path: `docs/screenshots/my-stall-${page.viewportSize()!.width}.png`, fullPage: true });

  await page.getByRole("link", { name: "See your stall page as visitors do" }).click();
  await expect(page).toHaveURL(new RegExp(`/${world.slug}/stalls/e2e-chestnut-cart$`));
  await expect(page.locator("p", { hasText: "Roast chestnuts and hot cocoa, by the bandstand." })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "Hot cocoa" })).toBeVisible();
});

test("a trader without a stall is told how to get one", async ({ page }) => {
  await page.goto("/login?next=%2Ftrader%2Fstall");
  const form = page.locator("#sign-in-form");
  await form.getByLabel("Email").fill("trader@example.com");
  await form.getByLabel("Password", { exact: true }).fill("Markthalle-Trader-2026");
  await form.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("You do not have a stall yet.")).toBeVisible();
});
