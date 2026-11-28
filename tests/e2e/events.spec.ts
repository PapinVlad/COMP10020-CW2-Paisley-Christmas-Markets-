import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "./helpers/axe";

// What's on (Should): each market's events, day by day, in its own time.

test("What's on lists the events day by day, with times, places and no serious accessibility issues", async ({ page }) => {
  await page.goto("/paisley/events");
  await expect(page.getByRole("heading", { level: 1, name: "What’s on" })).toBeVisible();
  const days = page.locator("main ol > li > h2");
  await expect(days).toHaveText(["Saturday 5 December", "Sunday 6 December", "Saturday 12 December", "Sunday 13 December"]);
  const lights = page.locator("li.px-frame", { has: page.getByRole("heading", { name: "Lights switch-on" }) });
  await expect(lights).toContainText("17:00–18:00");
  await expect(lights).toContainText("Bandstand");
  await expectNoSeriousA11yViolations(page);
  await page.screenshot({ path: `docs/screenshots/events-${page.viewportSize()!.width}.png`, fullPage: true });
});

test("the second market shows its own events", async ({ page }) => {
  await page.goto("/winter-lights/events");
  await expect(page.getByRole("heading", { name: "Lantern parade" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lights switch-on" })).toHaveCount(0);
});
