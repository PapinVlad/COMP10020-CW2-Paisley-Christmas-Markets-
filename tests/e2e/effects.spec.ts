import { expect, test } from "@playwright/test";

// pixelfx effects: falling snow over the hero and a sparkle on an opened stall.
// Both are decoration: hidden from assistive technology, and off under reduced motion.

const market = process.env.DEFAULT_MARKET_SLUG ?? "paisley";

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("snow falls over the hero sky, drawn at a whole-number scale", async ({ page }) => {
    await page.goto(`/${market}`);
    const snow = page.getByTestId("snowfall");
    await expect(snow).toHaveAttribute("aria-hidden", "true");
    // the canvas gets its size once the effect has loaded, and then has snow on it
    await expect.poll(async () => snow.evaluate((c: HTMLCanvasElement) => c.width), { timeout: 10_000 }).toBeGreaterThan(0);
    await expect
      .poll(
        async () =>
          snow.evaluate((c: HTMLCanvasElement) => {
            const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
            let lit = 0;
            for (let i = 3; i < d.length; i += 4) if (d[i] > 0) lit++;
            return lit;
          }),
        { timeout: 10_000 },
      )
      .toBeGreaterThan(50);
    const scale = await snow.evaluate((c: HTMLCanvasElement) => c.getBoundingClientRect().width / c.width);
    expect(Number.isInteger(Math.round(scale * 1000) / 1000)).toBe(true);
    await page.screenshot({ path: `docs/screenshots/hero-snow-${page.viewportSize()!.width}.png` });
  });

  test("Pause animations hides the snow", async ({ page }) => {
    await page.goto(`/${market}`);
    const snow = page.getByTestId("snowfall");
    await expect.poll(async () => snow.evaluate((c: HTMLCanvasElement) => c.width), { timeout: 10_000 }).toBeGreaterThan(0);
    await page.locator("section[aria-labelledby=hero-title]").getByRole("button", { name: /Pause animations/i }).click();
    await expect(snow).toHaveCSS("opacity", "0");
  });

  test("opening a stall plays a sparkle over it", async ({ page }) => {
    await page.goto(`/${market}`);
    await page.locator("#map").scrollIntoViewIfNeeded();
    const stall = page.locator(".map-plot[data-kind=stall]").first();
    await stall.click();
    const sparkle = page.locator(".map-sparkle");
    await expect(sparkle).toHaveCount(1);
    await expect(sparkle).toHaveAttribute("aria-hidden", "true");
    await expect(sparkle).toBeVisible();
  });
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("neither effect runs", async ({ page }) => {
    await page.goto(`/${market}`);
    await page.waitForTimeout(1500);
    expect(await page.getByTestId("snowfall").evaluate((c: HTMLCanvasElement) => c.width)).toBe(300); // never sized: the default canvas
    await page.locator(".map-plot[data-kind=stall]").first().click();
    await expect(page.locator(".map-sparkle")).toBeHidden();
  });
});
