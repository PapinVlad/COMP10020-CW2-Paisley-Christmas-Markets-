import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "./helpers/axe";

const market = process.env.DEFAULT_MARKET_SLUG;
if (!market) throw new Error("DEFAULT_MARKET_SLUG must be set in .env.local for E2E tests");

// A second slug proves that one set of pages serves any market.
const otherMarket = "winter-lights";

// Every page of the site (public market pages and shared pages), with its placeholder heading.
const routes = [
  { path: `/${market}`, heading: /.+/ },
  { path: `/${market}/stalls`, heading: "Stalls" },
  { path: `/${market}/stalls/hot-chestnuts`, heading: "Stall: hot-chestnuts" },
  { path: `/${market}/visit`, heading: "Plan your visit" },
  { path: `/${market}/events`, heading: "What's on" },
  { path: `/${market}/faq`, heading: "Frequently asked questions" },
  { path: `/${market}/traders`, heading: "For traders" },
  { path: `/${market}/apply/A7`, heading: "Apply for plot A7" },
  { path: `/${otherMarket}`, heading: "Winter Lights" },
  { path: "/login", heading: "Sign in" },
  { path: "/trader", heading: "My applications" },
  { path: "/trader/stall", heading: "My stall" },
  { path: "/account", heading: "My data" },
  { path: "/admin", heading: "Admin overview" },
  { path: "/admin/applications", heading: "Applications" },
  { path: "/admin/applications/123", heading: "Application 123" },
  { path: "/admin/content", heading: "Market content" },
  { path: "/privacy", heading: "Privacy policy" },
  { path: "/accessibility", heading: "Accessibility statement" },
];

for (const { path, heading } of routes) {
  test(`${path} renders and has no serious accessibility violations`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(page.getByRole("main")).toBeVisible();
    await expectNoSeriousA11yViolations(page);
    expect(errors, errors.join("\n")).toEqual([]);
  });
}

test("/ redirects to the default market", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(new RegExp(`/${market}$`));
});

test("a request for / gets a temporary (307) redirect", async ({ request }) => {
  const response = await request.get("/", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers()["location"]).toBe(`/${market}`);
});

test("market pages link within their own market", async ({ page }) => {
  await page.goto(`/${otherMarket}`);
  const mainNav = page.getByRole("navigation", { name: "Main" });
  await expect(mainNav.getByRole("link", { name: "FAQ" })).toHaveAttribute(
    "href",
    `/${otherMarket}/faq`,
  );
});

// URLs that match no route at all get a real 404 status.
for (const path of [`/${market}/no-such-page`, "/admin/no-such-page"]) {
  test(`unknown URL ${path} shows the not-found page with a 404`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  });
}

// An invalid market slug matches /[market], and the layout calls notFound()
// after streaming has started. Under Cache Components the status then stays
// 200 (documented Next.js behaviour), but the page is the not-found page and
// is marked noindex so search engines drop it.
test("an invalid market slug shows the not-found page and is not indexed", async ({ page }) => {
  await page.goto("/Not_A_Valid_Slug");
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
  // Streaming can insert the tag twice; what matters is that it is there.
  await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
});

test("header navigation moves between pages and marks the current one", async ({ page }) => {
  await page.goto(`/${market}`);
  const mainNav = page.getByRole("navigation", { name: "Main" });

  await mainNav.getByRole("link", { name: "Stalls" }).click();
  await expect(page).toHaveURL(new RegExp(`/${market}/stalls$`));
  await expect(page.getByRole("heading", { level: 1, name: "Stalls" })).toBeVisible();
  await expect(mainNav.getByRole("link", { name: "Stalls" })).toHaveAttribute("aria-current", "page");
  await expect(mainNav.getByRole("link", { name: "Visit" })).not.toHaveAttribute("aria-current");

  await mainNav.getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
});

test("keyboard users can skip straight to the content", async ({ page }) => {
  await page.goto(`/${market}/visit`);
  await page.keyboard.press("Tab");

  const skipLink = page.getByRole("link", { name: "Skip to content" });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeVisible();

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});
