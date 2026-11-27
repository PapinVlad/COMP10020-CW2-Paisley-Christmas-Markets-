import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/**
 * Runs axe against WCAG 2.x A/AA rules and fails on serious or critical
 * violations. The message lists rule ids so a failure is easy to act on.
 */
export async function expectNoSeriousA11yViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  const serious = results.violations.filter(
    (v) => v.impact === "serious" || v.impact === "critical",
  );
  const summary = serious.map((v) => `${v.id} (${v.impact}): ${v.help}`).join("\n");
  expect(serious, summary).toEqual([]);
}
