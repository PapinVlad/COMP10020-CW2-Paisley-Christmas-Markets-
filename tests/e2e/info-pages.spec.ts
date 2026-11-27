import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "./helpers/axe";

const market = process.env.DEFAULT_MARKET_SLUG ?? "paisley";
const h2s = (page: import("@playwright/test").Page) => page.getByRole("main").getByRole("heading", { level: 2 }).allTextContents();

test.describe("visit page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/${market}/visit`);
  });

  test("has dates, hours, special dates, address, transport and accessibility", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "Plan your visit" })).toBeVisible();
    expect(await h2s(page)).toEqual(["Opening hours", "Where", "Getting here", "Accessibility", "Anything else?"]);
    await expect(page.getByRole("table", { name: "Usual opening hours by day" }).getByRole("row")).toHaveCount(7);
    await expect(page.getByRole("row", { name: "Thursday 12:00–21:00" })).toBeVisible();
    const special = page.getByRole("listitem").filter({ hasText: "Tuesday 1 December" });
    await expect(special).toContainText("Closed · Closed for maintenance");
    await expect(page.getByText("County Square, Paisley PA1 1BN").first()).toBeVisible();
    await expect(page.getByText(/Gilmour Street station/)).toBeVisible();
    await expect(page.getByText(/step-free routes/)).toBeVisible();
    await expectNoSeriousA11yViolations(page);
  });

  test("links to the address on OpenStreetMap, without embedding a map", async ({ page }) => {
    const link = page.getByRole("link", { name: "Open County Square in OpenStreetMap" });
    await expect(link).toHaveAttribute("href", "https://www.openstreetmap.org/search?query=County%20Square%2C%20Paisley%20PA1%201BN");
    await expect(page.locator("iframe")).toHaveCount(0);
  });

  test("the footer's 'How to get here' lands on the travel section", async ({ page }) => {
    await page.goto(`/${market}`);
    await page.getByRole("contentinfo").getByRole("link", { name: "How to get here" }).click();
    await expect(page).toHaveURL(new RegExp(`/${market}/visit#getting-here$`));
    await expect(page.getByRole("heading", { level: 2, name: "Getting here" })).toBeInViewport();
  });
});

test.describe("FAQ page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/${market}/faq`);
  });

  test("groups every question by audience, visitors first", async ({ page }) => {
    expect(await h2s(page)).toEqual(["For visitors", "For traders"]);
    // From mock/db.json: Paisley has 8 visitor and 5 trader questions.
    await expect(page.locator("#visitors details")).toHaveCount(8);
    await expect(page.locator("#traders details")).toHaveCount(5);
    await expectNoSeriousA11yViolations(page);
  });

  test("jump links lead to each group, and a question opens by keyboard", async ({ page }) => {
    await page.getByRole("navigation", { name: "On this page" }).getByRole("link", { name: /For traders/ }).click();
    await expect(page).toHaveURL(/#traders$/);
    const question = page.locator("#traders summary", { hasText: "Can I withdraw an application?" });
    await question.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText("at any time while it is still pending")).toBeVisible();
    await expect(page.getByRole("link", { name: "Plots, fees and how to apply" })).toHaveAttribute("href", `/${market}/traders`);
  });
});

test.describe("traders page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/${market}/traders`);
  });

  test("covers why trade here, plots and fees, three steps, rules and free plots", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "For traders" })).toBeVisible();
    expect(await h2s(page)).toEqual([
      "Why trade at Paisley Christmas Markets",
      "Plots and fees",
      "How to apply, in three steps",
      "The rules",
      "9 plots are free",
    ]);
    const plots = page.locator("#plots");
    await expect(plots.getByRole("heading", { level: 3 })).toHaveText(["Standard hut", "Food and drink hut"]);
    await expect(plots.getByText("£1,450 for the season")).toBeVisible();
    await expect(page.locator("#how ol > li")).toHaveCount(3);
    await expect(page.locator("#rules li")).toHaveCount(5);
    await expectNoSeriousA11yViolations(page);
  });

  test("every free plot can be claimed from here", async ({ page }) => {
    const claims = page.getByRole("list", { name: "Free plots" }).getByRole("link");
    await expect(claims).toHaveCount(9);
    await page.getByRole("link", { name: "See the free plots", exact: true }).click();
    await expect(page).toHaveURL(/#free-plots$/);
    await claims.first().click();
    await expect(page).toHaveURL(new RegExp(`/${market}/apply/A3$`));
  });

  test("the second market shows its own trader information", async ({ page }) => {
    await page.goto("/winter-lights/traders");
    await expect(page.getByRole("heading", { level: 2, name: "Why trade at Winter Lights Market" })).toBeVisible();
    await expect(page.locator("#plots").getByRole("heading", { level: 3 })).toHaveText(["Lantern stall"]);
    await expect(page.getByText("£380 for the season")).toBeVisible();
    await expect(page.getByText("Standard hut")).toHaveCount(0);
  });
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  // Regression: when these pages read params inside <Suspense>, the static HTML held only
  // the page title and the content sat in a hidden <div> that a script swapped in.
  test("the market pages still show their content", async ({ page }) => {
    const pages: [string, string][] = [
      [`/${market}`, "The market map"],
      [`/${market}/stalls`, "Search stalls"],
      [`/${market}/visit`, "Getting here"],
      [`/${market}/faq`, "For traders"],
      [`/${market}/traders`, "Plots and fees"],
    ];
    for (const [path, text] of pages) {
      await page.goto(path);
      await expect(page.getByRole("main").getByText(text, { exact: true }).first(), path).toBeVisible();
    }
    await page.goto(`/${market}/stalls`);
    await expect(page.getByRole("button", { name: "Plot A1: drinks, Hans’s Glühwein Hütte" })).toBeVisible();
  });
});
