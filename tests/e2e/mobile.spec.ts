import { expect, test } from "@playwright/test";

// The mobile-native floor (what can be checked in a browser; touch feel still needs a real phone).

test("each market colours the phone's status bar with its own night blue", async ({ page }) => {
  await page.goto("/paisley");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#1e2f57");
  await page.goto("/winter-lights");
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#123a48");
});

test("zoom is never disabled", async ({ page }) => {
  await page.goto("/paisley");
  const viewport = await page.locator('meta[name="viewport"]').getAttribute("content");
  expect(viewport).toContain("width=device-width");
  expect(viewport).not.toMatch(/user-scalable\s*=\s*(no|0)|maximum-scale/);
});

test("form fields are at least 16px, so iOS does not zoom into them", async ({ page }) => {
  await page.goto("/login?mode=signup");
  const sizes = await page.locator("main input:not([type=checkbox]):not([type=hidden]), main textarea, main select").evaluateAll((els) =>
    els.map((el) => parseFloat(getComputedStyle(el).fontSize)),
  );
  expect(sizes.length).toBeGreaterThan(0);
  for (const s of sizes) expect(s).toBeGreaterThanOrEqual(16);
});

test("no grey flash on tap, and the map keeps sideways swipes to itself", async ({ page }) => {
  await page.goto("/paisley");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("-webkit-tap-highlight-color"))).toMatch(
    /rgba\(0, 0, 0, 0\)|transparent/,
  );
  await expect(page.locator(".market-map").first()).toHaveCSS("overscroll-behavior-x", "contain");
});
