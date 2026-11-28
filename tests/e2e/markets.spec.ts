import { expect, test } from "@playwright/test";

const market = process.env.DEFAULT_MARKET_SLUG ?? "paisley";

test.describe("markets from the data layer", () => {
  test("each market shows its own name and text from the mock API", async ({ page }) => {
    await page.goto(`/${market}`);
    await expect(page.getByRole("heading", { level: 1, name: "Paisley Christmas Markets" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Paisley Christmas Markets" }).first()).toBeVisible();

    await page.goto("/winter-lights");
    await expect(page.getByRole("heading", { level: 1, name: "Winter Lights Market" })).toBeVisible();
    await expect(page.getByText("Lanterns, hot chocolate and makers by the river.")).toBeVisible();
    await expect(page).toHaveTitle(/Winter Lights Market/);
  });

  test("the second market brings its own palette (same components, different theme)", async ({ page }) => {
    const headerColour = async (path: string) => {
      await page.goto(path);
      return page.locator("header").first().evaluate((el) => getComputedStyle(el).backgroundColor);
    };
    const paisley = await headerColour(`/${market}`);
    const winter = await headerColour("/winter-lights");
    expect(paisley).toBe("rgb(30, 47, 87)"); // night-800 default
    expect(winter).toBe("rgb(18, 58, 72)"); // night-800 from winter-lights' theme
  });

  test("a well-formed but unknown market shows the not-found page and is not indexed", async ({ page }) => {
    await page.goto("/no-such-market");
    await expect(page.getByRole("heading", { level: 1, name: /This stall hasn.t been built yet/ })).toBeVisible();
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
  });
});
