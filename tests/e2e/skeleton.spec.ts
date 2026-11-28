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
  { path: `/${market}/stalls/bratwurst-brothers`, heading: "Bratwurst Brothers" },
  { path: `/${market}/visit`, heading: "Plan your visit" },
  { path: `/${market}/events`, heading: "What’s on" },
  { path: `/${market}/faq`, heading: "Frequently asked questions" },
  { path: `/${market}/traders`, heading: "For traders" },
  // a free plot in the seed data (the form itself is covered in apply.spec.ts)
  { path: `/${market}/apply/A3`, heading: "Apply for plot A3" },
  { path: `/${otherMarket}`, heading: "Winter Lights" },
  { path: "/login", heading: "Sign in" },
  // needs an account since Iteration 3: signed out, it leads to sign-in
  { path: "/trader", heading: "Sign in" },
  // needs an account since Iteration 5 (covered in my-stall.spec.ts)
  { path: "/trader/stall", heading: "Sign in" },
  // needs an account since Iteration 5 (covered in account.spec.ts)
  { path: "/account", heading: "Sign in" },
  // organisers only since Iteration 4: signed out, every admin page leads to sign-in
  // (the pages themselves are covered in admin.spec.ts)
  { path: "/admin", heading: "Sign in" },
  { path: "/admin/applications", heading: "Sign in" },
  { path: "/admin/applications/123", heading: "Sign in" },
  { path: "/admin/content", heading: "Sign in" },
  { path: "/privacy", heading: "Privacy policy" },
  { path: "/accessibility", heading: "Accessibility statement" },
];

for (const { path, heading } of routes) {
  test(`${path} renders and has no serious accessibility violations`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      // with the resource's address, so a failing request can be identified
      if (msg.type() === "error") errors.push(`${msg.text()} (${msg.location().url})`);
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
  // On narrow screens the links are behind the Menu button.
  const menu = page.getByRole("button", { name: "Menu" });
  if (await menu.isVisible()) await menu.click();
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
    await expect(page.getByRole("heading", { level: 1, name: /This stall hasn.t been built yet/ })).toBeVisible();
  });
}

// An invalid market slug matches /[market], and the layout calls notFound()
// after streaming has started. Under Cache Components the status then stays
// 200 (documented Next.js behaviour), but the page is the not-found page and
// is marked noindex so search engines drop it.
test("an invalid market slug shows the not-found page and is not indexed", async ({ page }) => {
  await page.goto("/Not_A_Valid_Slug");
  await expect(page.getByRole("heading", { level: 1, name: /This stall hasn.t been built yet/ })).toBeVisible();
  // Streaming can insert the tag twice; what matters is that it is there.
  await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
});

// Header navigation (desktop row and mobile menu) is tested in header.spec.ts.

test("keyboard users can skip straight to the content", async ({ page }) => {
  await page.goto(`/${market}/visit`);
  await page.keyboard.press("Tab");

  const skipLink = page.getByRole("link", { name: "Skip to content" });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeVisible();

  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});
