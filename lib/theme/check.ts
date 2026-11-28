import { contrastRatio } from "@/lib/theme/contrast";
import { contrastPairs, palette, type PaletteToken } from "@/lib/theme/palette";

export type PaletteProblem = { fg: PaletteToken; bg: PaletteToken; use: string; ratio: number; min: number };

/** The palette a market actually shows: the defaults with its overrides on top. */
export function effectivePalette(overrides: Partial<Record<string, string>>): Record<PaletteToken, string> {
  return Object.fromEntries(palette.map((c) => [c.token, overrides[c.token] ?? c.hex])) as Record<PaletteToken, string>;
}

/**
 * Every colour pair the UI uses that would fall below its WCAG 2.2 minimum
 * with these overrides. An empty list means the theme can be saved.
 */
export function paletteProblems(overrides: Partial<Record<string, string>>): PaletteProblem[] {
  const colours = effectivePalette(overrides);
  return contrastPairs
    .map((p) => ({ fg: p.fg, bg: p.bg, use: p.use, min: p.min, ratio: contrastRatio(colours[p.fg], colours[p.bg]) }))
    .filter((p) => p.ratio < p.min);
}
