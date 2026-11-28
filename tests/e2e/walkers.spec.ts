import { expect, test, type Page } from "@playwright/test";

const market = process.env.DEFAULT_MARKET_SLUG ?? "paisley";

const walkers = (page: Page) => page.getByTestId("map-walkers");
const playState = (page: Page) =>
  page.locator(".walker").first().evaluate((el) => getComputedStyle(el).animationPlayState);
const position = (page: Page) =>
  page.locator('[data-walker="santa"]').evaluate((el) => {
    const r = el.getBoundingClientRect();
    return `${Math.round(r.x)},${Math.round(r.y)}`;
  });

test.describe("walking visitors on the map", () => {
  test.use({ reducedMotion: "no-preference" });

  test.beforeEach(async ({ page }) => {
    await page.goto(`/${market}`);
    await page.getByRole("region", { name: /Market map/ }).scrollIntoViewIfNeeded();
  });

  test("are decoration: hidden from assistive tech and never in the way of a click", async ({ page }) => {
    // From mock/db.json: Paisley has three east-west paths, so three visitors and Father Christmas.
    await expect(page.locator(".walker")).toHaveCount(4);
    await expect(walkers(page)).toHaveAttribute("aria-hidden", "true");
    expect(await walkers(page).evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
    // A hut can always be clicked, whoever is walking past it.
    await page.getByRole("button", { name: "Plot A1: drinks, Hans’s Glühwein Hütte" }).click();
    await expect(page.getByRole("dialog", { name: "Hans’s Glühwein Hütte" })).toBeVisible();
  });

  test("walk along the paths", async ({ page }) => {
    const before = await position(page);
    await expect.poll(() => position(page), { timeout: 5_000 }).not.toBe(before);
  });

  test("stop when animations are paused", async ({ page }) => {
    // The off-screen observer reports asynchronously: wait until it has seen the map.
    await expect(walkers(page)).not.toHaveAttribute("data-offscreen");
    expect(await playState(page)).toBe("running");
    await page.locator("section[aria-labelledby=hero-title]").getByRole("button", { name: "Pause animations" }).click();
    await expect.poll(() => playState(page)).toBe("paused");
    const frozen = await position(page);
    await page.waitForTimeout(1_500);
    expect(await position(page)).toBe(frozen);
  });

  test("pause while the map is off screen", async ({ page }) => {
    await expect(walkers(page)).not.toHaveAttribute("data-offscreen");
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(page.getByRole("region", { name: /Market map/ })).not.toBeInViewport();
    await expect(walkers(page)).toHaveAttribute("data-offscreen", "");
    await expect.poll(() => playState(page)).toBe("paused");
  });

  test("are not drawn in the list view", async ({ page }) => {
    await page.getByRole("button", { name: "List", pressed: false }).click();
    await expect(page.locator(".walker")).toHaveCount(0);
  });
});
