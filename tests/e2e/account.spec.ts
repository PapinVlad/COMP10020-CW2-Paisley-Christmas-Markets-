import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import demoAccounts from "../../lib/auth/demo-accounts.json" with { type: "json" };
import { expectNoSeriousA11yViolations } from "./helpers/axe";

// My data: view, export, consent change and account deletion, against the
// linked Supabase project. The trader who is deleted is a throwaway user with
// an application and an approved stall in a throwaway market.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
test.skip(!url || !secret, "needs the Supabase keys in .env.local");
test.describe.configure({ mode: "serial" });

const demoTrader = demoAccounts.find((a) => a.role === "trader")!;
let admin: SupabaseClient;
const world = { marketId: "", plotId: "", userId: "", email: "", password: "" };

test.beforeAll(async () => {
  admin = createClient(url!, secret!, { auth: { persistSession: false } });
  const { data: template } = await admin.from("markets").select("*").eq("slug", "paisley").single();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _id, created_at: _c, ...row } = template!;
  const slug = `e2e-${randomUUID().slice(0, 8)}`;
  const { data: market } = await admin.from("markets").insert({ ...row, slug, name: `E2E Account Market ${slug.slice(4)}` }).select("id").single();
  world.marketId = market!.id;
  const { data: plot } = await admin.from("plots").insert({ market_id: market!.id, code: "A1", col: 1, row: 2, status: "occupied" }).select("id").single();
  world.plotId = plot!.id;

  world.email = `e2e-account-${randomUUID().slice(0, 8)}@example.com`;
  world.password = `E2e-${randomUUID()}`;
  const { data: user } = await admin.auth.admin.createUser({
    email: world.email,
    password: world.password,
    email_confirm: true,
    user_metadata: { consents: { privacy_policy: true, marketing: false } },
  });
  world.userId = user.user!.id;
  await admin.from("applications").insert({
    market_id: market!.id,
    plot_id: plot!.id,
    applicant_id: world.userId,
    business_name: "E2E Leaving Bakery",
    contact_name: "Test Person",
    email: world.email,
    phone: "0141 496 0000",
    category: "food",
    products: ["Stollen"],
    status: "approved",
    decided_at: new Date().toISOString(),
  });
  await admin.from("stalls").insert({
    market_id: market!.id,
    plot_id: plot!.id,
    trader_id: world.userId,
    slug: "e2e-leaving-bakery",
    name: "E2E Leaving Bakery",
    category: "food",
    products: ["Stollen"],
  });
});

test.afterAll(async () => {
  if (world.marketId) await admin.from("markets").delete().eq("id", world.marketId);
  if (world.userId) await admin.auth.admin.deleteUser(world.userId).catch(() => undefined);
});

async function signIn(page: Page, email: string, password: string) {
  await page.goto("/login?next=%2Faccount");
  const form = page.locator("#sign-in-form");
  await form.getByLabel("Email").fill(email);
  await form.getByLabel("Password", { exact: true }).fill(password);
  await form.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/account$/);
}

test("My data needs an account", async ({ page }) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);
});

test("the privacy policy names who is responsible and every purpose", async ({ page }) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Who is responsible" })).toBeVisible();
  await expect(page.getByRole("row", { name: /News emails/ })).toContainText("Consent, which you can withdraw at any time");
  await expect(page.getByRole("link", { name: "privacy@example.com" })).toHaveAttribute("href", "mailto:privacy@example.com");
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.filter((v) => v.impact === "serious" || v.impact === "critical")).toEqual([]);
});

test("the demo trader sees their data but cannot delete the shared account", async ({ page }) => {
  await signIn(page, demoTrader.email, demoTrader.password);
  await expect(page.getByRole("heading", { level: 1, name: "My data" })).toBeVisible();
  await expect(page.locator("#account").getByText(demoTrader.email, { exact: true })).toBeVisible();
  await expect(page.getByText("This is a shared demo account, so it cannot be deleted.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete my account and data" })).toHaveCount(0);
  await expectNoSeriousA11yViolations(page);
});

test("the demo trader cannot change the shared password", async ({ page }) => {
  await signIn(page, demoTrader.email, demoTrader.password);
  await expect(page.getByRole("heading", { level: 1, name: "My data" })).toBeVisible();
  // Signed in, the new-password page is reachable without a reset e-mail.
  // The same password is typed, so a missing guard cannot lock anyone out.
  await page.goto("/login/new-password");
  const form = page.locator("main form");
  await form.getByLabel("New password").fill(demoTrader.password);
  await form.getByLabel("Type it again").fill(demoTrader.password);
  await form.getByRole("button", { name: "Save new password" }).click();
  await expect(page.getByText("This is a shared demo account, so its password cannot be changed.")).toBeVisible();
  await expect(page).toHaveURL(/\/login\/new-password$/);
});

test("a trader sees, exports and changes their data, then deletes everything", async ({ page }) => {
  await signIn(page, world.email, world.password);
  const width = page.viewportSize()!.width;

  // What is shown
  await expect(page.locator("#account").getByText(world.email, { exact: true })).toBeVisible();
  await expect(page.getByText(/E2E Leaving Bakery, plot A1 at E2E Account Market/)).toBeVisible();
  await expect(page.getByText(/it disappears from the market map and the plot becomes free/)).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await page.screenshot({ path: `docs/screenshots/account-${width}.png`, fullPage: true });

  // Changing the news-email consent records a new row
  await page.getByLabel("Yes, send me news").check();
  await page.getByRole("button", { name: "Save my choice" }).click();
  await expect(page.locator("main").getByRole("status").filter({ hasText: "Saved: markets may send you news by email." })).toBeFocused();
  await expect(page.getByLabel("Yes, send me news")).toBeChecked();
  // saving the same answer again records nothing new
  await page.getByRole("button", { name: "Save my choice" }).click();
  await expect(page.locator("main").getByRole("status").filter({ hasText: "No change: you had already said yes." })).toBeVisible();

  // every answer of the application is on the page, not only in the download
  const application = page.locator("details").filter({ hasText: "E2E Leaving Bakery, plot A1" });
  await application.locator("summary").click();
  await expect(application.getByText("0141 496 0000")).toBeVisible();
  await expect(application.getByText("Test Person")).toBeVisible();

  // The export: exactly this user's data
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download my data (JSON)" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^markthalle-my-data-\d{4}-\d{2}-\d{2}\.json$/);
  const exported = JSON.parse(await readFile((await download.path())!, "utf8"));
  expect(exported.account).toMatchObject({ id: world.userId, email: world.email, role: "trader" });
  expect(exported.applications).toHaveLength(1);
  expect(exported.applications[0]).toMatchObject({ businessName: "E2E Leaving Bakery", plot: "A1", status: "approved" });
  expect(exported.stalls).toEqual([expect.objectContaining({ name: "E2E Leaving Bakery", plot: "A1" })]);
  // newest first: the change just made, then the two given at sign-up
  const consents = exported.consents.map((c: { purpose: string; granted: boolean }) => [c.purpose, c.granted]);
  expect(consents[0]).toEqual(["marketing", true]);
  expect(consents).toHaveLength(3);
  expect(consents).toEqual(expect.arrayContaining([["marketing", false], ["privacy_policy", true]]));
  expect(JSON.stringify(exported)).not.toContain(demoTrader.email);

  // Deleting: the typed email must match
  await page.getByLabel("Type your email address to confirm").fill("someone-else@example.com");
  await page.getByRole("button", { name: "Delete my account and data" }).click();
  await expect(page.getByText("That is not the email address of this account")).toBeVisible();
  await page.getByLabel("Type your email address to confirm").fill(world.email);
  await page.getByRole("button", { name: "Delete my account and data" }).click();
  // deleting signs out everywhere and calls the Auth admin API: allow it more time under a loaded test run
  await expect(page).toHaveURL(/\/account\/deleted$/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Your account is deleted" })).toBeVisible();
  await page.screenshot({ path: `docs/screenshots/account-deleted-${width}.png`, fullPage: true });

  // Gone: the user, their profile, applications, consents and stall; the plot is free again
  const { data: user } = await admin.auth.admin.getUserById(world.userId);
  expect(user.user).toBeNull();
  const counts = await Promise.all(
    [
      admin.from("profiles").select("id", { count: "exact", head: true }).eq("id", world.userId),
      admin.from("applications").select("id", { count: "exact", head: true }).eq("applicant_id", world.userId),
      admin.from("consents").select("id", { count: "exact", head: true }).eq("user_id", world.userId),
      admin.from("stalls").select("id", { count: "exact", head: true }).eq("trader_id", world.userId),
    ].map(async (q) => (await q).count),
  );
  expect(counts).toEqual([0, 0, 0, 0]);
  const { data: plot } = await admin.from("plots").select("status").eq("id", world.plotId).single();
  expect(plot!.status).toBe("free");
  world.userId = "";

  // Signed out: My data asks to sign in again
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login/);
});
