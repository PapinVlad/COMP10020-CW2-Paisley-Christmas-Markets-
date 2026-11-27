import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "./helpers/axe";

test.describe("/styleguide", () => {
  test("renders every section with no serious accessibility violations", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto("/styleguide");
    await expect(page.getByRole("heading", { level: 1, name: "Styleguide" })).toBeVisible();
    for (const section of ["References", "Palette", "Contrast", "Typography", "Buttons", "Stall cards", "Form fields", "Night surface"]) {
      await expect(page.getByRole("heading", { level: 2, name: section })).toBeVisible();
    }
    await expectNoSeriousA11yViolations(page);
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("is hidden from search engines and from the navigation", async ({ page }) => {
    await page.goto("/styleguide");
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    await expect(page.locator('a[href="/styleguide"]')).toHaveCount(0);
  });

  test("the error field is announced with its message", async ({ page }) => {
    await page.goto("/styleguide");
    const email = page.getByLabel("Email");
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(email).toHaveAccessibleDescription(/Enter a full email address/);
  });

  test("buttons and fields are reachable by keyboard with a visible focus outline", async ({ page }) => {
    await page.goto("/styleguide");
    const button = page.getByRole("button", { name: "Explore the market" }).first();
    await button.focus();
    await expect(button).toBeFocused();
    const outline = await button.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).toBe("solid");
  });
});
