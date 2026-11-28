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

test("Pause animations is on every page, and the choice holds from the first frame of the next page", async ({ page }) => {
  // the control is in the footer of inner market pages and of shared pages
  for (const path of ["/paisley/stalls", "/paisley/faq", "/login"]) {
    await page.goto(path);
    await expect(page.getByRole("contentinfo").getByRole("button", { name: "Pause animations" })).toBeVisible();
  }
  await page.goto("/paisley/stalls");
  await page.getByRole("contentinfo").getByRole("button", { name: "Pause animations" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "paused");
  // a fresh load of another page starts paused (set before React runs)
  await page.goto("/paisley/visit");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "paused");
  await expect(page.getByRole("contentinfo").getByRole("button", { name: "Play animations" })).toHaveAttribute("aria-pressed", "true");
});

test("a hut shows its name on keyboard focus", async ({ page }) => {
  await page.goto("/paisley");
  const hut = page.locator(".map-plot[data-kind=stall]").first();
  await hut.focus();
  const tag = await hut.evaluate((el) => {
    const s = getComputedStyle(el, "::after");
    return { display: s.display, content: s.content };
  });
  expect(tag.display).toBe("block");
  expect(tag.content).toContain(await hut.getAttribute("data-name"));
});

test("pages reflow at 320px: nothing sticks out sideways outside a scroll area (WCAG 1.4.10)", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/paisley", "/paisley/stalls", "/paisley/visit", "/paisley/events", "/paisley/apply/A3", "/login", "/privacy", "/accessibility"]) {
    await page.goto(path);
    const sticking = await page.evaluate(() =>
      [...document.querySelectorAll("main *")].filter((el) => {
        if (el.getBoundingClientRect().right <= innerWidth + 1) return false;
        for (let a = el.parentElement; a; a = a.parentElement) if (["auto", "scroll", "hidden"].includes(getComputedStyle(a).overflowX)) return false;
        return true;
      }).length,
    );
    expect(sticking, path).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBe(0);
  }
});
