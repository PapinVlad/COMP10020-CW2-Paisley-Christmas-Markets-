import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "./helpers/axe";

// The stall page (Should): what a stall sells, and where it stands on the map.

test("a stall page shows what it sells and its plot, with no serious accessibility issues", async ({ page }) => {
  await page.goto("/paisley/stalls/bratwurst-brothers");
  await expect(page.getByRole("heading", { level: 1, name: "Bratwurst Brothers" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "On the counter" })).toBeVisible();
  await expect(page.locator("main")).toContainText("Food");
  await expect(page.getByRole("heading", { name: "More food stalls" })).toBeVisible();
  await expectNoSeriousA11yViolations(page);
  await page.screenshot({ path: `docs/screenshots/stall-page-${page.viewportSize()!.width}.png`, fullPage: true });
});

test("the map's stall dialog leads to the stall page, and Find it on the map leads back to the hut", async ({ page }) => {
  await page.goto("/paisley");
  await page.getByRole("button", { name: /Bratwurst Brothers/ }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Stall page" }).click();
  await expect(page).toHaveURL(/\/paisley\/stalls\/bratwurst-brothers$/);

  const find = page.getByRole("link", { name: "Find it on the map" });
  const href = await find.getAttribute("href");
  expect(href).toMatch(/^\/paisley#plot-[A-Z]\d{1,2}$/);
  await find.click();
  const hut = page.locator(`[id="${href!.split("#")[1]}"]`);
  await expect(hut).toHaveAttribute("aria-label", /Bratwurst Brothers/);
  await expect(hut).toBeInViewport();
  await expect(hut).toHaveCSS("outline-style", "solid");
});

test("other stalls of the same kind are linked, and an unknown stall is not found", async ({ page }) => {
  await page.goto("/paisley/stalls/bratwurst-brothers");
  const more = page.locator("section", { has: page.getByRole("heading", { name: "More food stalls" }) });
  await more.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/paisley\/stalls\/[a-z0-9-]+$/);
  await expect(page.locator("main")).toContainText("Food");

  await page.goto("/paisley/stalls/no-such-stall");
  await expect(page.getByRole("heading", { level: 1, name: /This stall hasn.t been built yet/ })).toBeVisible();
});
