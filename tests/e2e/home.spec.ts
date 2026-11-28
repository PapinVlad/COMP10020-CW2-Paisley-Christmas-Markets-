import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "./helpers/axe";

const market = process.env.DEFAULT_MARKET_SLUG ?? "paisley";
// From mock/db.json: Paisley has 24 plots, 14 stalls, 9 free, 1 unavailable.
const STALLS = 14;
const FREE = 9;

test.describe("market home page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/${market}`);
  });

  test("has every section from the brief, in order", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "Paisley Christmas Markets" })).toBeVisible();
    const h2s = await page.getByRole("main").getByRole("heading", { level: 2 }).allTextContents();
    expect(h2s).toEqual([
      "About Paisley Christmas Markets",
      "The market map",
      "Opening hours",
      "Questions visitors ask",
      "Want a stall?",
    ]);
  });

  test("shows the dates and a live opening status", async ({ page }) => {
    const hero = page.locator("section", { has: page.getByRole("heading", { level: 1 }) });
    await expect(hero.getByText("28 November to 23 December 2026")).toBeVisible();
    await expect(hero.getByText(/^(Open now until \d\d:\d\d|Opens (today|tomorrow|on .+) at \d\d:\d\d|Closed for the season)$/)).toBeVisible();
  });

  test("counts stalls from the data", async ({ page }) => {
    await expect(page.getByText("Stalls this season")).toBeVisible();
    await expect(page.locator("dd", { hasText: new RegExp(`^${STALLS}$`) })).toBeVisible();
  });

  test("the map has a button for every stall and free plot, and no serious accessibility issues", async ({ page }) => {
    const map = page.getByRole("region", { name: /Market map/ });
    await expect(map.getByRole("button", { name: /^Plot [A-Z]\d+: (food|drinks|crafts|gifts),/ })).toHaveCount(STALLS);
    await expect(map.getByRole("button", { name: /^Plot [A-Z]\d+: free/ })).toHaveCount(FREE);
    await expect(map.getByRole("img", { name: /not available/ })).toHaveCount(1);
    await expectNoSeriousA11yViolations(page);
  });

  test("the keyboard opens a stall's dialog, and Escape returns focus to the hut", async ({ page }) => {
    const hut = page.getByRole("button", { name: "Plot A1: drinks, Hans’s Glühwein Hütte" });
    await hut.focus();
    await page.keyboard.press("Enter");

    const dialog = page.getByRole("dialog", { name: "Hans’s Glühwein Hütte" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Kinderpunsch")).toBeVisible();
    await expect(dialog.getByText("Plot A1")).toBeVisible();
    await expectNoSeriousA11yViolations(page);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(hut).toBeFocused();
  });

  test("a free plot invites traders and leads to its application", async ({ page }) => {
    await page.getByRole("button", { name: "Plot A3: free, available to traders" }).click();
    const dialog = page.getByRole("dialog", { name: "Plot A3 is free" });
    await expect(dialog.getByText("Are you a trader? Claim this spot")).toBeVisible();
    await dialog.getByRole("link", { name: "Claim plot A3" }).click();
    await expect(page).toHaveURL(new RegExp(`/${market}/apply/A3$`));
    await expect(page.getByRole("heading", { level: 1, name: "Apply for plot A3" })).toBeVisible();
  });

  test("the list view mirrors the map", async ({ page }) => {
    await page.getByRole("button", { name: "List", pressed: false }).click();
    await expect(page.getByRole("button", { name: "List", pressed: true })).toBeVisible();
    const list = page.getByRole("list", { name: "Plots" });
    await expect(list.getByRole("listitem")).toHaveCount(24);
    await expect(list.getByRole("link", { name: /^Claim plot/ })).toHaveCount(FREE);
    await expect(list.getByRole("link", { name: "Hans’s Glühwein Hütte" })).toBeVisible();
    await expect(list.getByText("Not available this season")).toHaveCount(1);
  });

  test("the FAQ preview opens like an accordion", async ({ page }) => {
    const item = page.getByText("Is it free to get in?");
    await item.click();
    await expect(page.getByText("Yes. There are no tickets")).toBeVisible();
  });

  test("'Explore the market' jumps to the map", async ({ page }) => {
    await page.getByRole("link", { name: "Explore the market" }).click();
    await expect(page).toHaveURL(/#map$/);
    await expect(page.getByRole("heading", { level: 2, name: "The market map" })).toBeInViewport();
  });

  test("animations can be paused, and the choice is remembered", async ({ page }) => {
    const toggle = page.locator("section[aria-labelledby=hero-title]").getByRole("button", { name: "Pause animations" });
    await toggle.click();
    await expect(page.locator("section[aria-labelledby=hero-title]").getByRole("button", { name: "Play animations" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "paused");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "paused");
    const santa = await page.locator(".sprite-santa").evaluate((el) => getComputedStyle(el).animationName);
    expect(santa).toBe("none");
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("nothing animates when the visitor asks for reduced motion", async ({ page }) => {
    await page.goto(`/${market}`);
    const names = await page.evaluate(() =>
      [".sprite-santa", ".garland-bulb-a", ".map-plot[data-category]", ".walker", ".walker-face", ".walker-strip"].map((sel) => {
        const el = document.querySelector(sel);
        return el ? getComputedStyle(el).animationName : "missing";
      }),
    );
    expect(names).toEqual(["none", "none", "none", "none", "none", "none"]);
  });
});

test("the second market's home page uses its own data", async ({ page }) => {
  await page.goto("/winter-lights");
  await expect(page.getByRole("heading", { level: 1, name: "Winter Lights Market" })).toBeVisible();
  await expect(page.getByRole("region", { name: /Market map/ }).getByRole("button")).toHaveCount(8);
  await expect(page.getByText("3 huts are still free.")).toBeVisible();
});
