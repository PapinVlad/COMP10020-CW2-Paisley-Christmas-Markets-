import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "./helpers/axe";

// The trader application flow against the linked Supabase project.
// Each test run signs up its own throwaway trader (e2e-apply-…@example.com);
// deleting it afterwards removes its applications and consents (cascade).

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
test.skip(!url || !secret, "needs the Supabase keys in .env.local");

const admin = () => createClient(url!, secret!, { auth: { persistSession: false } });
const created: string[] = [];

async function newTrader() {
  const email = `e2e-apply-${randomUUID().slice(0, 8)}@example.com`;
  const password = `E2e-${randomUUID()}`;
  const { data, error } = await admin().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { consents: { privacy_policy: true, marketing: false } },
  });
  if (error) throw error;
  created.push(data.user.id);
  return { id: data.user.id, email, password };
}

async function plotCode(status: "free" | "occupied") {
  const { data: market } = await admin().from("markets").select("id").eq("slug", "paisley").single();
  const { data } = await admin().from("plots").select("code").eq("market_id", market!.id).eq("status", status).order("code").limit(1).single();
  return data!.code as string;
}

/** The application form's email field (its label reads "Email (required)"). */
const emailField = (page: Page) => page.getByRole("textbox", { name: /^Email/ });

async function signInInline(page: Page, email: string, password: string) {
  const form = page.locator("#sign-in-form");
  await form.getByLabel("Email").fill(email);
  await form.getByLabel("Password", { exact: true }).fill(password);
  await form.getByRole("button", { name: "Sign in" }).click();
}

test.afterAll(async () => {
  for (const id of created.splice(0)) await admin().auth.admin.deleteUser(id);
});

test.describe("apply for a plot", () => {
  test("signed out: step 1 is the account, signing in opens the form on the same page", async ({ page }) => {
    const trader = await newTrader();
    const code = await plotCode("free");
    await page.goto(`/paisley/apply/${code}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Apply for plot ${code}`);
    await expect(page.getByRole("heading", { name: "1. Your account" })).toBeVisible();
    await expect(page.getByText("Sign in or create an account first")).toBeVisible();
    await expect(page.getByRole("link", { name: "Create account" })).toHaveAttribute("href", `/paisley/apply/${code}?mode=signup`);

    await signInInline(page, trader.email, trader.password);
    await expect(page).toHaveURL(new RegExp(`/paisley/apply/${code}$`));
    await expect(page.getByText(`Signed in as ${trader.email}`)).toBeVisible();
    await expect(emailField(page)).toHaveValue(trader.email);
  });

  test("invalid input is caught with messages under the fields, and the whole flow works", async ({ page }, testInfo) => {
    const trader = await newTrader();
    const code = await plotCode("free");
    await page.goto(`/paisley/apply/${code}`);
    await signInInline(page, trader.email, trader.password);
    const send = page.getByRole("button", { name: `Send application for plot ${code}` });
    await expect(send).toBeVisible();

    // 1. Empty submit: every required field explains itself; focus goes to the first.
    await emailField(page).fill("");
    await send.click();
    for (const message of [
      "Enter the name of your business",
      "Choose what you will sell",
      "List at least one product",
      "Enter your name",
      "Enter your email address",
      "Enter a phone number",
      "Agree to this to send your application",
    ]) {
      await expect(page.getByText(message)).toBeVisible();
    }
    await expect(page.getByLabel(/^Business name/)).toBeFocused();
    await expectNoSeriousA11yViolations(page);
    const width = testInfo.project.name === "mobile" ? 375 : 1280;
    await page.screenshot({ path: `docs/screenshots/apply-errors-${width}.png`, fullPage: true });

    // 2. A malformed phone number.
    await page.getByLabel(/^Business name/).fill("E2E Test Bakery (fictional)");
    await page.getByText("Food", { exact: true }).click();
    await page.getByLabel(/^Products/).fill("Stollen\n\nLebkuchen");
    await page.getByLabel(/^Your name/).fill("Test Person");
    await emailField(page).fill(trader.email);
    await page.getByLabel(/^Phone/).fill("call me");
    await page.getByLabel(/I agree that Paisley Christmas Markets/).check();
    await send.click();
    await expect(page.getByText("Enter a phone number like 0141 496 0000")).toBeVisible();
    await expect(page.getByLabel(/^Phone/)).toBeFocused();

    // 3. Fixed: the application is sent and shows as pending.
    await page.getByLabel(/^Phone/).fill("0141 496 0000");
    await send.click();
    await expect(page).toHaveURL(new RegExp(`/paisley/apply/${code}\\?sent=1$`));
    await expect(page.getByRole("heading", { level: 1, name: "Application sent" })).toBeVisible();
    // the tab title (read by the route announcer) says so too
    await expect(page).toHaveTitle(new RegExp(`^Application sent: plot ${code}`));
    await expect(page.getByRole("status")).toContainText("Waiting for a decision");
    await page.screenshot({ path: `docs/screenshots/apply-success-${width}.png`, fullPage: true });

    // The database holds a pending application and the consents from this form.
    const { data: rows } = await admin().from("applications").select("status, products, category, phone").eq("applicant_id", trader.id);
    expect(rows).toEqual([{ status: "pending", products: ["Stollen", "Lebkuchen"], category: "food", phone: "0141 496 0000" }]);
    const { data: consents } = await admin().from("consents").select("purpose, granted").eq("user_id", trader.id);
    // two from sign-up, two from this application
    expect(consents?.filter((c) => c.purpose === "privacy_policy" && c.granted)).toHaveLength(2);
    expect(consents?.filter((c) => c.purpose === "marketing" && !c.granted)).toHaveLength(2);

    // Coming back to the plot shows the pending application instead of a second form.
    await page.goto(`/paisley/apply/${code}`);
    await expect(page.getByText(/You applied for this plot on .* as E2E Test Bakery/)).toBeVisible();
    await expect(page.getByRole("button", { name: /Send application/ })).toHaveCount(0);

    // 4. My applications lists it; withdrawing asks first, then confirms.
    await page.goto("/trader");
    const card = page.getByRole("listitem").filter({ hasText: `Plot ${code}` });
    await expect(card).toContainText("Waiting for a decision");
    await expect(card).toContainText("E2E Test Bakery (fictional)");
    await page.screenshot({ path: `docs/screenshots/trader-${width}.png`, fullPage: true });
    await card.getByRole("button", { name: "Withdraw" }).click();
    await expect(card.getByRole("button", { name: "Yes, withdraw" })).toBeFocused();
    await card.getByRole("button", { name: "Keep it" }).click();
    await expect(card.getByRole("button", { name: "Withdraw" })).toBeFocused();
    await card.getByRole("button", { name: "Withdraw" }).click();
    await page.screenshot({ path: `docs/screenshots/trader-withdraw-confirm-${width}.png`, fullPage: true });
    await card.getByRole("button", { name: "Yes, withdraw" }).click();
    const done = page.locator("main").getByRole("status");
    await expect(done).toContainText(`Your application for plot ${code} is withdrawn`);
    await expect(done).toBeFocused();
    await expect(page.getByRole("listitem").filter({ hasText: `Plot ${code}` })).toContainText("Withdrawn");
    await expectNoSeriousA11yViolations(page);

    // A withdrawn application can be followed by a new one.
    await page.goto(`/paisley/apply/${code}`);
    await expect(page.getByRole("button", { name: `Send application for plot ${code}` })).toBeVisible();
  });

  test("a new trader can create an account inline and is brought back to the plot", async ({ page }) => {
    const code = await plotCode("free");
    const email = `e2e-apply-${randomUUID().slice(0, 8)}@example.com`;
    await page.goto(`/paisley/apply/${code}?mode=signup`);
    // marketing is asked once, on the application, not again when the account is made here
    await expect(page.getByLabel(/Send me news/)).toHaveCount(0);
    await emailField(page).fill(email);
    await page.getByLabel("Password", { exact: true }).fill("a-long-password");
    await page.getByLabel(/I have read the/).check();
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(new RegExp(`/paisley/apply/${code}$`));
    await expect(page.getByText(`Signed in as ${email}`)).toBeVisible();
    const { data } = await admin().auth.admin.listUsers({ perPage: 200 });
    const user = data.users.find((u) => u.email === email);
    if (user) created.push(user.id);
    expect(user).toBeTruthy();
  });

  test("a taken plot says so and points to the free ones", async ({ page }) => {
    const code = await plotCode("occupied");
    await page.goto(`/paisley/apply/${code}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Plot ${code} is taken`);
    await expect(page.getByRole("link", { name: "See the free plots on the map" })).toHaveAttribute("href", "/paisley#map");
    const free = await plotCode("free");
    await expect(page.getByRole("list", { name: "Free plots" }).getByRole("link", { name: `Claim plot ${free}` })).toHaveAttribute(
      "href",
      `/paisley/apply/${free}`,
    );
  });

  test("unknown or malformed plot codes show the not-found page and are not indexed", async ({ page }) => {
    // notFound() inside a streamed page is a "soft" 404 (status 200 + noindex); see PROGRESS "Gotchas".
    for (const path of ["/paisley/apply/Z9", "/paisley/apply/abc", "/no-such-market/apply/A1"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1, name: "Page not found" }), path).toBeVisible();
      await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    }
  });

  test("My applications needs an account", async ({ page }) => {
    await page.goto("/trader");
    await expect(page).toHaveURL(/\/login\?next=%2Ftrader$/);
  });
});
