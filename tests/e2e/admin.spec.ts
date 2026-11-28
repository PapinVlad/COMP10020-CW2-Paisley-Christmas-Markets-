import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import demoAccounts from "../../lib/auth/demo-accounts.json" with { type: "json" };
import { expectNoSeriousA11yViolations } from "./helpers/axe";

// The admin area against the linked Supabase project. Each run builds a
// throwaway market (a copy of Paisley's row under a random slug) with its own
// plots, FAQ and two test traders' applications; the organiser demo account
// works on it, and everything is deleted afterwards. The live demo markets are
// never changed.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
test.skip(!url || !secret, "needs the Supabase keys in .env.local");
test.describe.configure({ mode: "serial" });

const organiser = demoAccounts.find((a) => a.role === "admin")!;
const trader = demoAccounts.find((a) => a.role === "trader")!;
let admin: SupabaseClient;

const world = {
  slug: "",
  marketId: "",
  name: "",
  users: [] as string[],
  winner: "", // application to approve (plot A1)
  rival: "", // second application for A1, auto-rejected on approval
  other: "", // application for A2, to reject by hand
};

async function newTrader() {
  const { data, error } = await admin.auth.admin.createUser({
    email: `e2e-admin-${randomUUID().slice(0, 8)}@example.com`,
    password: `E2e-${randomUUID()}`,
    email_confirm: true,
    user_metadata: { consents: { privacy_policy: true, marketing: false } },
  });
  if (error) throw error;
  world.users.push(data.user.id);
  return data.user.id;
}

test.beforeAll(async () => {
  admin = createClient(url!, secret!, { auth: { persistSession: false } });
  const { data: template } = await admin.from("markets").select("*").eq("slug", "paisley").single();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _id, created_at: _c, ...row } = template!;
  world.slug = `e2e-${randomUUID().slice(0, 8)}`;
  world.name = `E2E Market ${world.slug.slice(4)}`;
  const { data: market, error } = await admin
    .from("markets")
    .insert({ ...row, slug: world.slug, name: world.name, hero_title: world.name })
    .select("id")
    .single();
  if (error) throw error;
  world.marketId = market.id;

  const { data: plots } = await admin
    .from("plots")
    .insert([
      { market_id: market.id, code: "A1", col: 1, row: 2, status: "free" },
      { market_id: market.id, code: "A2", col: 2, row: 2, status: "free" },
    ])
    .select("id, code");
  const plot = Object.fromEntries(plots!.map((p) => [p.code, p.id]));
  await admin.from("faqs").insert({
    market_id: market.id,
    audience: "visitor",
    question: "Is there a cloakroom?",
    answer: "No, sorry.",
    sort_order: 1,
    featured: true,
  });

  const [t1, t2] = [await newTrader(), await newTrader()];
  const application = (applicant: string, plotId: string, business: string) => ({
    market_id: market.id,
    plot_id: plotId,
    applicant_id: applicant,
    business_name: business,
    contact_name: "Test Person",
    email: "e2e@example.com",
    phone: "0141 496 0000",
    category: "food",
    products: ["Stollen", "Lebkuchen"],
    description: "Created by the admin E2E test.",
  });
  const { data: apps, error: appError } = await admin
    .from("applications")
    .insert([
      application(t1, plot.A1, "E2E Approved Bakery"),
      application(t2, plot.A1, "E2E Rival Cocoa"),
      application(t2, plot.A2, "E2E Rejected Candles"),
    ])
    .select("id, business_name");
  if (appError) throw appError;
  const id = (name: string) => apps!.find((a) => a.business_name === name)!.id;
  [world.winner, world.rival, world.other] = [id("E2E Approved Bakery"), id("E2E Rival Cocoa"), id("E2E Rejected Candles")];
});

test.afterAll(async () => {
  if (world.marketId) await admin.from("markets").delete().eq("id", world.marketId);
  for (const id of world.users) await admin.auth.admin.deleteUser(id);
});

/** Report screenshots: docs/screenshots/admin-<name>-<width>.png */
const shot = (page: Page, name: string, project: string) =>
  page.screenshot({ path: `docs/screenshots/admin-${name}-${project === "mobile" ? 375 : 1280}.png`, fullPage: true });

async function signIn(page: Page, email: string, password: string, next: string) {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  const form = page.locator("#sign-in-form");
  await form.getByLabel("Email").fill(email);
  await form.getByLabel("Password", { exact: true }).fill(password);
  await form.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((u) => u.pathname === next.split("?")[0]);
}

test("the admin area is for organisers only", async ({ page }) => {
  await page.goto("/admin/applications");
  await expect(page).toHaveURL(/\/login\?next=%2Fadmin/);

  await signIn(page, trader.email, trader.password, "/trader");
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Admin" })).toHaveCount(0);
});

test("an organiser approves an application and the stall appears on the map", async ({ page }, testInfo) => {
  await signIn(page, organiser.email, organiser.password, "/admin");
  const admin_nav = page.getByRole("navigation", { name: "Admin" });
  await expect(admin_nav.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "page");

  // Overview: this market has 3 applications waiting.
  const row = page.getByRole("row").filter({ hasText: world.name });
  await expect(row).toContainText("3 to review");
  await expectNoSeriousA11yViolations(page);
  await shot(page, "overview", testInfo.project.name);
  await row.getByRole("link", { name: "3 to review" }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/applications\\?status=pending&market=${world.slug}$`));
  await expect(page.getByRole("status").filter({ hasText: `3 applications waiting for a decision at ${world.name}.` })).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await shot(page, "queue", testInfo.project.name);

  // The application, with the rival for the same plot pointed out.
  await page.getByRole("link", { name: "E2E Approved Bakery" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "E2E Approved Bakery" })).toBeVisible();
  await expect(page.getByText("One other trader has also applied for plot")).toBeVisible();
  // the stall mix of the market is shown to decide with
  await expect(page.getByRole("heading", { name: `Stalls at ${world.name} now` })).toBeVisible();
  // the rival is named before approving, with the note it will get
  const approveSection = page.locator("section", { has: page.getByRole("heading", { name: "Approve" }) });
  await expect(approveSection.getByRole("listitem")).toHaveText(["E2E Rival Cocoa"]);
  await expectNoSeriousA11yViolations(page);
  await shot(page, "application", testInfo.project.name);

  await page.getByLabel("Note to the trader").fill("Welcome to the market!");
  await page.getByRole("button", { name: "Approve and create the stall" }).click();
  // with a rival, approving asks first (it cannot be undone)
  await expect(page.getByRole("button", { name: "Yes, approve" })).toBeFocused();
  await page.getByRole("button", { name: "Yes, approve" }).click();
  const done = page.locator("main").getByRole("status").filter({ hasText: "Approved." });
  await expect(done).toContainText("1 other application for plot A1 was rejected.");
  await expect(done.getByRole("link", { name: "Next waiting: E2E Rejected Candles, plot A2" })).toBeVisible();
  await expect(done).toBeVisible();
  await expect(done).toBeFocused();
  await shot(page, "approved", testInfo.project.name);

  // The public map shows the new stall at once (the market's cache was expired).
  await page.goto(`/${world.slug}`);
  const stall = page.getByRole("button", { name: "Plot A1: food, E2E Approved Bakery" });
  await expect(stall).toBeVisible();
  await stall.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `docs/screenshots/admin-map-after-approval-${testInfo.project.name === "mobile" ? 375 : 1280}.png` });

  // The rival was rejected automatically, with a note; the trader's note was kept.
  const { data } = await admin.from("applications").select("id, status, admin_note").in("id", [world.winner, world.rival]);
  expect(Object.fromEntries(data!.map((a) => [a.id, [a.status, a.admin_note]]))).toEqual({
    [world.winner]: ["approved", "Welcome to the market!"],
    [world.rival]: ["rejected", "Another application for this plot was approved."],
  });
});

test("the queue can show the applications for one plot", async ({ page }) => {
  await signIn(page, organiser.email, organiser.password, `/admin/applications?status=all&market=${world.slug}&plot=A1`);
  await expect(page.getByRole("status").filter({ hasText: `2 applications at ${world.name}, plot A1.` })).toBeVisible();
  await page.getByRole("link", { name: "Show every plot" }).click();
  await expect(page.getByRole("status").filter({ hasText: `3 applications at ${world.name}.` })).toBeVisible();
});

test("rejecting needs a reason the trader will see", async ({ page }) => {
  await signIn(page, organiser.email, organiser.password, `/admin/applications/${world.other}`);
  await page.getByRole("button", { name: "Reject the application" }).click();
  await expect(page.getByText("Say why, so the trader knows")).toBeVisible();
  await expect(page.getByLabel(/^Why not\?/)).toBeFocused();
  await page.getByLabel(/^Why not\?/).fill("We already have enough candle stalls this season.");
  await page.getByRole("button", { name: "Reject the application" }).click();
  await expect(page.locator("main").getByRole("status").filter({ hasText: "Rejected." })).toBeVisible();
  const { data } = await admin.from("applications").select("status, admin_note").eq("id", world.other).single();
  expect(data).toEqual({ status: "rejected", admin_note: "We already have enough candle stalls this season." });
});

test("an organiser edits an FAQ and adds one, and both show on the public FAQ", async ({ page }, testInfo) => {
  await signIn(page, organiser.email, organiser.password, "/admin");
  await page.goto(`/admin/content/faq?market=${world.slug}`);
  await expect(page.getByRole("navigation", { name: "Content sections" }).getByRole("link", { name: "FAQ" })).toHaveAttribute(
    "aria-current",
    "page",
  );

  const item = page.locator("details").filter({ hasText: "Is there a cloakroom?" });
  await item.locator("summary").click();
  await item.getByLabel(/^Answer/).fill("Yes, next to the bandstand, free of charge.");
  await item.getByRole("button", { name: "Save question" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();

  const add = page.locator("section", { has: page.getByRole("heading", { name: "Add a question" }) });
  await add.getByRole("button", { name: "Add question" }).click();
  await expect(add.getByText("Enter the question")).toBeVisible();
  await add.getByLabel(/^Question/).fill("Can I bring my dog?");
  await add.getByLabel(/^Answer/).fill("Yes, on a lead.");
  await add.getByRole("button", { name: "Add question" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Question added." })).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await shot(page, "faq", testInfo.project.name);

  await page.goto(`/${world.slug}/faq`);
  await expect(page.getByText("Yes, next to the bandstand, free of charge.")).toBeAttached();
  await expect(page.getByText("Can I bring my dog?")).toBeVisible();
});

test("texts, hours and theme are edited with the same rules the site reads", async ({ page }, testInfo) => {
  await signIn(page, organiser.email, organiser.password, "/admin");

  // Texts: a new tagline reaches the public home page.
  await page.goto(`/admin/content?market=${world.slug}`);
  await page.getByLabel(/^Welcome line/).fill("Now with a skating rink");
  await page.getByRole("button", { name: "Save texts" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
  await page.goto(`/${world.slug}`);
  await expect(page.getByText("Now with a skating rink")).toBeVisible();

  // Unsaved edits: leaving asks first; staying keeps the edit.
  await page.goto(`/admin/content?market=${world.slug}`);
  await page.getByLabel(/^Tagline/).fill("Not saved yet");
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  page.once("dialog", (d) => d.dismiss());
  await page.getByRole("navigation", { name: "Content sections" }).getByRole("link", { name: "FAQ" }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/content\\?market=${world.slug}$`));
  await expect(page.getByLabel(/^Tagline/)).toHaveValue("Not saved yet");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("navigation", { name: "Content sections" }).getByRole("link", { name: "Dates and hours" }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/content/hours`));

  // Hours: a closing time before the opening time is refused, then Sunday is closed.
  await page.goto(`/admin/content/hours?market=${world.slug}`);
  const sunday = page.getByRole("group", { name: "Sunday", exact: true });
  await sunday.getByLabel("Closes").fill("09:00");
  await page.getByRole("button", { name: "Save dates and hours" }).click();
  await expect(sunday.getByText("Closing time must be after opening time")).toBeVisible();
  await shot(page, "hours-error", testInfo.project.name);
  await sunday.getByLabel("Closed").check();
  await page.getByRole("button", { name: "Save dates and hours" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
  const { data } = await admin.from("markets").select("opening_hours").eq("id", world.marketId).single();
  expect((data!.opening_hours as { weekly: { sun: unknown[] } }).weekly.sun).toEqual([]);

  // Theme: a palette that breaks contrast cannot be saved.
  await page.goto(`/admin/content/theme?market=${world.slug}`);
  await page.getByLabel(/^String light/).fill("#333333");
  await expect(page.getByText(/too low in contrast/).first()).toBeVisible();
  await page.getByRole("button", { name: "Save theme" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Primary button label");
  await expectNoSeriousA11yViolations(page);
  await shot(page, "theme-contrast-error", testInfo.project.name);
});
