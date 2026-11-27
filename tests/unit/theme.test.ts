import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contrastRatio, relativeLuminance } from "@/lib/theme/contrast";
import { contrastPairs, hexOf, palette } from "@/lib/theme/palette";

describe("contrastRatio", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    // #767676 on white is the classic "just passes AA" grey.
    expect(contrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
  });

  it("is symmetric", () => {
    expect(contrastRatio("#101a33", "#f4b63c")).toBeCloseTo(contrastRatio("#f4b63c", "#101a33"), 10);
  });

  it("rejects malformed colours", () => {
    expect(() => relativeLuminance("red")).toThrow(/#rrggbb/);
  });
});

describe("default palette", () => {
  it("has at most 16 colours, all distinct", () => {
    expect(palette.length).toBeLessThanOrEqual(16);
    expect(new Set(palette.map((c) => c.hex.toLowerCase())).size).toBe(palette.length);
  });

  it.each(contrastPairs.map((p) => [p.use, p] as const))("%s meets WCAG AA", (_use, pair) => {
    expect(contrastRatio(hexOf(pair.fg), hexOf(pair.bg))).toBeGreaterThanOrEqual(pair.min);
  });

  it("is declared with the same values in app/globals.css", () => {
    const css = readFileSync(join(process.cwd(), "app/globals.css"), "utf8");
    for (const { token, hex } of palette) {
      expect(css).toContain(`--${token}: ${hex};`);
    }
  });
});
