import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import demoAccounts from "../../lib/auth/demo-accounts.json" with { type: "json" };
import { expectNoSeriousA11yViolations } from "./helpers/axe";

// Sign-in, sign-up and sign-out against the linked Supabase project's Auth.
// Uses the demo accounts; the sign-up test creates an e2e-…@example.com user
// and deletes it afterwards with the secret key.

const secret = process.env.SUPABASE_SECRET_KEY;
test.skip(!secret || !process.env.NEXT_PUBLIC_SUPABASE_URL, "needs the Supabase keys in .env.local");

/** The form's own message (Next.js also has an empty role=alert route announcer). */
const formAlert = (page: Page) => page.locator("main").getByRole("alert");

const organiser = demoAccounts.find((a) => a.role === "admin")!;
const trader = demoAccounts.find((a) => a.role === "trader")!;

/** On narrow screens the account links live behind the Menu button (retried until the page has hydrated). */
async function openMenuIfCollapsed(page: Page) {
  // The button says "Menu", then "Close" once open: find it by aria-controls instead.
  const menu = page.getByRole("banner").locator("button[aria-controls]");
  if (!(await menu.isVisible())) return;
  await expect(async () => {
    if ((await menu.getAttribute("aria-expanded")) !== "true") await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true", { timeout: 1000 });
  }).toPass();
}

async function signIn(page: Page, email: string, password: string) {
  const form = page.locator("#sign-in-form");
  await form.getByLabel("Email").fill(email);
  await form.getByLabel("Password", { exact: true }).fill(password);
  await form.getByRole("button", { name: "Sign in" }).click();
}

test.describe("sign in", () => {
  test("the demo trader's details fill the form, and signing in lands on My applications", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("link", { name: "Sign in", exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Use the trader details" }).click();
    await expect(page.getByRole("status").filter({ hasText: "trader details are filled in" })).toBeVisible();
    await expect(page.locator("#sign-in-form").getByRole("button", { name: "Sign in" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/trader$/);

    // The header now offers the trader's own pages and a way out, and nothing for other roles.
    await openMenuIfCollapsed(page);
    const account = page.getByRole("navigation", { name: "Account" });
    await expect(account.getByRole("link", { name: "My applications" })).toHaveAttribute("aria-current", "page");
    await expect(account.getByRole("link", { name: "My data" })).toHaveAttribute("href", "/account");
    await expect(page.getByRole("banner").getByRole("link", { name: "Admin" })).toHaveCount(0);
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/paisley$/);
    await openMenuIfCollapsed(page);
    await expect(page.getByRole("navigation", { name: "Account" }).getByRole("link", { name: "Sign in" })).toBeVisible();
  });

  test("an organiser lands in the admin area", async ({ page }) => {
    await page.goto("/login");
    await signIn(page, organiser.email, organiser.password);
    await expect(page).toHaveURL(/\/admin$/);
    await openMenuIfCollapsed(page);
    const account = page.getByRole("navigation", { name: "Account" });
    await expect(account.getByRole("link", { name: "Admin" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("banner").getByRole("link", { name: "My applications" })).toHaveCount(0);
  });

  test("a signed-in visitor who opens /login is sent on", async ({ page }) => {
    await page.goto("/login");
    await signIn(page, trader.email, trader.password);
    await expect(page).toHaveURL(/\/trader$/);
    await page.goto("/login");
    await expect(page).toHaveURL(/\/trader$/);
  });

  test("signing out on a market page stays on that page", async ({ page }) => {
    await page.goto("/login?next=/paisley/faq");
    await signIn(page, trader.email, trader.password);
    await expect(page).toHaveURL(/\/paisley\/faq$/);
    await expect(page.getByRole("heading", { level: 1, name: "Frequently asked questions" })).toBeVisible();
    await openMenuIfCollapsed(page);
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/paisley\/faq$/);
  });

  test("a wrong password is explained in an alert that takes focus, and the email is kept", async ({ page }) => {
    await page.goto("/login");
    await signIn(page, trader.email, "definitely-wrong");
    const alert = formAlert(page);
    await expect(alert).toContainText("The email or password is incorrect");
    await expect(alert).toBeFocused();
    await expect(page.locator("#sign-in-form").getByLabel("Email")).toHaveValue(trader.email);
    await expect(page).toHaveURL(/\/login$/);
  });

  test("empty and malformed input is caught in the browser, with focus on the first problem", async ({ page }) => {
    await page.goto("/login");
    const form = page.locator("#sign-in-form");
    await form.getByRole("button", { name: "Sign in" }).click();
    await expect(form.getByText("Enter your email address")).toBeVisible();
    await expect(form.getByText("Enter your password")).toBeVisible();
    await expect(form.getByLabel("Email")).toBeFocused();
    await expect(form.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");

    await form.getByLabel("Email").fill("not-an-email");
    await form.getByRole("button", { name: "Sign in" }).click();
    await expect(form.getByText("Enter an email address like name@example.com")).toBeVisible();
  });

  test("coming from a plot, the page says which one and returns there afterwards", async ({ page }) => {
    await page.goto("/login?next=/paisley/apply/A3");
    await expect(page.locator("main")).toContainText("You are applying for plot A3 at Paisley Christmas Markets");
    await expect(page.getByRole("link", { name: "Back to the market map" })).toHaveAttribute("href", "/paisley#map");
    // the trader demo account is listed first here
    await expect(page.getByRole("button", { name: /^Use the .* details$/ }).first()).toHaveText("Use the trader details");
    await expect(page.getByRole("link", { name: "Create account" })).toHaveAttribute("href", "/login?mode=signup&next=%2Fpaisley%2Fapply%2FA3");
    await signIn(page, trader.email, trader.password);
    await expect(page).toHaveURL(/\/paisley\/apply\/A3$/);
  });

  test("an outside ?next= is ignored", async ({ page }) => {
    await page.goto("/login?next=https://evil.example/");
    await signIn(page, trader.email, trader.password);
    await expect(page).toHaveURL(/\/trader$/);
  });

  test("the password can be shown, and the page has no serious accessibility issues", async ({ page }) => {
    await page.goto("/login");
    const password = page.locator("#sign-in-form").getByLabel("Password", { exact: true });
    await expect(password).toHaveAttribute("type", "password");
    await page.getByLabel("Show password").check();
    await expect(password).toHaveAttribute("type", "text");
    await expectNoSeriousA11yViolations(page);
  });
});

test.describe("create an account", () => {
  const created: string[] = [];
  const admin = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, secret!, { auth: { persistSession: false } });

  test.afterAll(async () => {
    for (const id of created) await admin().auth.admin.deleteUser(id);
  });

  test("the privacy policy must be accepted; marketing starts unticked", async ({ page }) => {
    await page.goto("/login?mode=signup");
    await expect(page.getByRole("heading", { level: 1, name: "Create an account" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Create account" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByLabel(/Send me news/)).not.toBeChecked();
    // reading the policy does not throw away the half-filled form
    await expect(page.getByRole("link", { name: /privacy policy \(opens in a new tab\)/ })).toHaveAttribute("target", "_blank");
    await page.getByLabel("Email", { exact: true }).fill(`e2e-${randomUUID().slice(0, 8)}@example.com`);
    await page.getByLabel("Password", { exact: true }).fill("a-long-password");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Accept the privacy policy to create an account")).toBeVisible();
    await expect(page.getByLabel(/I have read the/)).toBeFocused();
    await expectNoSeriousA11yViolations(page);
  });

  test("a new trader is signed in, and their consents are stored with a timestamp", async ({ page }) => {
    const email = `e2e-${randomUUID().slice(0, 8)}@example.com`;
    await page.goto("/login?mode=signup");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Password", { exact: true }).fill("a-long-password");
    await page.getByLabel(/I have read the/).check();
    await page.getByRole("button", { name: "Create account" }).click();

    // Confirmation e-mails are off for the demo (DECISIONS.md); with them on, a notice appears instead.
    await expect(page.getByRole("status").or(page.locator("h1", { hasText: "My applications" })).first()).toBeVisible();
    const { data } = await admin().auth.admin.listUsers({ perPage: 200 });
    const user = data.users.find((u) => u.email === email);
    expect(user, "the account exists").toBeTruthy();
    created.push(user!.id);
    await expect(page).toHaveURL(/\/trader$/);

    const { data: consents } = await admin().from("consents").select("purpose, granted, created_at").eq("user_id", user!.id).order("purpose");
    expect(consents?.map(({ purpose, granted }) => ({ purpose, granted }))).toEqual([
      { purpose: "marketing", granted: false },
      { purpose: "privacy_policy", granted: true },
    ]);
    const { data: profile } = await admin().from("profiles").select("role").eq("id", user!.id).single();
    expect(profile?.role).toBe("trader");
  });
});

test.describe("signed out", () => {
  test("shared pages offer only Sign in, not pages that need an account", async ({ page }) => {
    await page.goto("/privacy");
    await openMenuIfCollapsed(page);
    const banner = page.getByRole("banner");
    await expect(banner.getByRole("link", { name: "Sign in" })).toBeVisible();
    for (const name of ["My applications", "My data", "Admin"]) {
      await expect(banner.getByRole("link", { name })).toHaveCount(0);
    }
  });
});

test.describe("reset password", () => {
  test("asks for a valid email, and is reachable from sign-in", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Forgot your password?" }).click();
    await expect(page).toHaveURL(/\/login\/reset$/);
    await page.getByRole("button", { name: "Send me a link" }).click();
    await expect(page.getByText("Enter your email address")).toBeVisible();
    await expectNoSeriousA11yViolations(page);
    // A valid request is not sent from tests: the built-in mailer allows 2 e-mails an hour.
  });

  test("an expired or reused link explains what to do", async ({ page }) => {
    await page.goto("/auth/callback?code=not-a-real-code&next=/login/new-password");
    await expect(page).toHaveURL(/\/login\?error=link$/);
    await expect(formAlert(page)).toContainText("That link has expired or was already used");
    await page.goto("/login/new-password");
    await expect(page.getByRole("heading", { level: 1, name: "This link has expired" })).toBeVisible();
  });
});
