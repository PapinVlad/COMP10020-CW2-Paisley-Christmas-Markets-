import { expect, test, type Page } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "./helpers/axe";

const market = process.env.DEFAULT_MARKET_SLUG ?? "paisley";

/** On narrow screens the links live behind the Menu button. */
async function openMenuIfCollapsed(page: Page) {
  const menu = page.getByRole("button", { name: "Menu" });
  if (await menu.isVisible()) await menu.click();
}

test.describe("header", () => {
  test("navigates between pages and marks the current one", async ({ page }) => {
    await page.goto(`/${market}`);
    await openMenuIfCollapsed(page);
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Stalls" }).click();
    await expect(page).toHaveURL(new RegExp(`/${market}/stalls$`));
    await expect(page.getByRole("heading", { level: 1, name: "Stalls" })).toBeVisible();

    await openMenuIfCollapsed(page);
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Stalls" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "Visit" })).not.toHaveAttribute("aria-current");

    await page.getByRole("link", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("offers 'For traders' as the highlighted action", async ({ page }) => {
    await page.goto(`/${market}`);
    await openMenuIfCollapsed(page);
    // The home page also has a "For traders" link in its trader band; this test is about the header.
    await page.getByRole("banner").getByRole("link", { name: "For traders" }).click();
    await expect(page).toHaveURL(new RegExp(`/${market}/traders$`));
  });

  test("shows the market's own name as the home link", async ({ page }) => {
    await page.goto(`/${market}/faq`);
    await page.getByRole("banner").getByRole("link", { name: "Paisley Christmas Markets" }).click();
    await expect(page).toHaveURL(new RegExp(`/${market}$`));
  });
});

test.describe("mobile menu", () => {
  test.beforeEach(async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "the menu button only exists on narrow screens");
    await page.goto(`/${market}`);
  });

  test("opens and closes by keyboard, and Escape returns focus to the button", async ({ page }) => {
    const button = page.getByRole("button", { name: "Menu" });
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await button.focus();
    await page.keyboard.press("Enter");

    const close = page.getByRole("button", { name: "Close" });
    await expect(close).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Visit" })).toBeVisible();
    await expectNoSeriousA11yViolations(page);

    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();
    await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
  });

  test("closes after following a link", async ({ page }) => {
    await page.getByRole("button", { name: "Menu" }).click();
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "FAQ" }).click();
    await expect(page).toHaveURL(new RegExp(`/${market}/faq$`));
    await expect(page.getByRole("button", { name: "Menu" })).toHaveAttribute("aria-expanded", "false");
  });
});

test.describe("market footer", () => {
  test("shows where, when and the key links", async ({ page }) => {
    await page.goto(`/${market}`);
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByText("County Square, Paisley PA1 1BN")).toBeVisible();
    await expect(footer.getByText("28 November to 23 December 2026")).toBeVisible();
    await expect(footer.getByText("Mon–Wed")).toBeVisible();
    for (const name of ["FAQ", "Privacy", "Accessibility", "Trader and organiser sign-in", "How to get here"]) {
      await expect(footer.getByRole("link", { name })).toBeVisible();
    }
    await expect(footer).toContainText("Powered by Markthalle");
  });

  test("uses the second market's own details", async ({ page }) => {
    await page.goto("/winter-lights");
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByText("Riverside Green, Northbridge NB1 2LT")).toBeVisible();
    await expect(footer.getByText("Mon–Tue")).toBeVisible();
    await expect(footer.getByText("Closed").first()).toBeVisible();
  });
});
