import { expect, test, type Page } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "./helpers/axe";

const market = process.env.DEFAULT_MARKET_SLUG ?? "paisley";
// From mock/db.json: Paisley has 14 stalls (5 food, 3 drinks, 3 crafts, 3 gifts) and 9 free plots.
const STALLS = 14;
const FREE = 9;

const search = (page: Page) => page.getByRole("searchbox", { name: "Search stalls" });
const status = (page: Page) => page.getByRole("status");
const map = (page: Page) => page.getByRole("region", { name: /Market map/ });
const stallList = (page: Page) => page.getByRole("list", { name: "Stalls" });
// The cards themselves, not the product lists nested inside them.
const cards = (page: Page) => stallList(page).locator(":scope > li");
const dimmed = (page: Page) => map(page).locator(".map-plot[data-dim]");
const bright = (page: Page) => map(page).locator(".map-plot:not([data-dim])");

test.describe("stall directory", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/${market}/stalls`);
  });

  test("opens on the map with every stall, and no serious accessibility issues", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "Stalls" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Map", pressed: true })).toBeVisible();
    await expect(status(page)).toHaveText(`${STALLS} stalls`);
    await expect(map(page).getByRole("button", { name: /^Plot [A-Z]\d+: (food|drinks|crafts|gifts),/ })).toHaveCount(STALLS);
    await expect(dimmed(page)).toHaveCount(0);
    await expectNoSeriousA11yViolations(page);
  });

  test("search ignores accents and case, and fades the other huts on the map", async ({ page }) => {
    await search(page).fill("GLUHWEIN");
    await expect(status(page)).toHaveText("1 stall matches “GLUHWEIN”");
    await expect(bright(page)).toHaveCount(1);
    await expect(bright(page)).toHaveAccessibleName("Plot A1: drinks, Hans’s Glühwein Hütte");
    // Every other plot, free ones included, fades back but stays on the map.
    await expect(dimmed(page)).toHaveCount(23);
    // A faded hut can still be opened.
    await map(page).getByRole("button", { name: /Bratwurst Brothers/ }).click();
    await expect(page.getByRole("dialog", { name: "Bratwurst Brothers" })).toBeVisible();
  });

  test("the category filter works by keyboard, and the list shows the same stalls", async ({ page }) => {
    await page.getByRole("radio", { name: /^All/ }).focus();
    await page.keyboard.press("ArrowRight"); // Food
    await page.keyboard.press("ArrowRight"); // Drinks
    await expect(page.getByRole("radio", { name: /^Drinks/ })).toBeChecked();
    await expect(status(page)).toHaveText("3 drinks stalls");
    await expect(bright(page)).toHaveCount(3);

    await page.getByRole("button", { name: "List", pressed: false }).click();
    await expect(cards(page)).toHaveCount(3);
    await expect(stallList(page).getByRole("heading", { level: 3 })).toHaveText([
      "Hans’s Glühwein Hütte",
      "Heiße Schokolade",
      "Apfelpunsch",
    ]);
    // Free plots are not drinks: their band hides while a filter is on.
    await expect(page.getByRole("heading", { name: /plots are still free/ })).toBeHidden();
    await expectNoSeriousA11yViolations(page);
  });

  test("category counts follow the search", async ({ page }) => {
    await expect(page.getByRole("radio", { name: "Food, 5 stalls" })).toBeVisible();
    await search(page).fill("hot");
    await expect(page.getByRole("radio", { name: "Drinks, 2 stalls" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Food, 0 stalls" })).toBeVisible();
  });

  test("the list mirrors the map: every stall as a card, and every free plot as a claim link", async ({ page }) => {
    await page.getByRole("button", { name: "List", pressed: false }).click();
    await expect(cards(page)).toHaveCount(STALLS);
    await expect(page.getByRole("heading", { name: `${FREE} plots are still free` })).toBeVisible();
    const claims = page.getByRole("list", { name: "Free plots" }).getByRole("link");
    await expect(claims).toHaveCount(FREE);
    await claims.first().click();
    await expect(page).toHaveURL(new RegExp(`/${market}/apply/A3$`));
  });

  test("a search with no match says so and offers a way back", async ({ page }) => {
    await search(page).fill("surfboards");
    await expect(status(page)).toHaveText("No stalls match “surfboards”");
    await expect(dimmed(page)).toHaveCount(24);
    await page.getByRole("button", { name: "Show all stalls" }).first().click();
    await expect(search(page)).toHaveValue("");
    await expect(status(page)).toHaveText(`${STALLS} stalls`);
    await expect(page.getByRole("radio", { name: /^All/ })).toBeChecked();
  });
});

test("the second market's directory uses its own stalls", async ({ page }) => {
  await page.goto("/winter-lights/stalls");
  await expect(page.getByRole("heading", { level: 1, name: "Stalls" })).toBeVisible();
  await expect(map(page).getByRole("button")).toHaveCount(8);
});
