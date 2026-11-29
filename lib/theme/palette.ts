/**
 * Default market palette: 16 colours, drawn from the market itself
 * (night sky, snow, timber huts, string lights, mulled wine, fir).
 *
 * This file is the single source of truth for the default theme.
 * app/globals.css declares the same values as CSS variables (a unit test keeps
 * them in sync). From Iteration 2 a market's own palette comes from
 * markets.theme and overrides these variables, so components must use the
 * token names, never hex values.
 */
export type PaletteColour = {
  token: string;
  hex: `#${string}`;
  name: string;
  role: string;
};

export const palette = [
  { token: "night-950", hex: "#101a33", name: "Midnight", role: "Body text, outlines, deepest sky" },
  { token: "night-800", hex: "#1e2f57", name: "Night sky", role: "Header, hero sky, night surfaces" },
  { token: "night-600", hex: "#34528a", name: "Dusk", role: "Links, input borders, secondary text" },
  { token: "snow-50", hex: "#f4f7fb", name: "Fresh snow", role: "Page ground, text on dark" },
  { token: "snow-200", hex: "#dce5ef", name: "Snow shade", role: "Panels, quiet fills" },
  { token: "frost-400", hex: "#9db0c6", name: "Frost", role: "Disabled fills, dividers, free plots" },
  { token: "wood-900", hex: "#3a2418", name: "Dark timber", role: "Plank shade, map outlines" },
  { token: "wood-700", hex: "#6e4128", name: "Timber", role: "Hut walls, plank buttons, muted text" },
  { token: "wood-500", hex: "#a8703f", name: "Plank", role: "Plank highlight, food category" },
  { token: "wood-300", hex: "#dca468", name: "Sunlit wood", role: "Counter tops, lantern shade" },
  { token: "gold-500", hex: "#f4b63c", name: "String light", role: "Primary action, lights, focus on night" },
  { token: "gold-200", hex: "#ffe39a", name: "Glow", role: "Light halo, selection, highlights" },
  { token: "wine-700", hex: "#8f1d2e", name: "Glühwein", role: "Errors, danger, drinks category" },
  { token: "wine-500", hex: "#c9374a", name: "Canopy red", role: "Striped roofs, error borders" },
  { token: "fir-800", hex: "#1d4a3a", name: "Fir", role: "Success, crafts category" },
  { token: "fir-500", hex: "#3f7f5d", name: "Pine", role: "Trees on the map, success borders" },
] as const satisfies readonly PaletteColour[];

export type PaletteToken = (typeof palette)[number]["token"];

export function hexOf(token: PaletteToken): string {
  const colour = palette.find((c) => c.token === token);
  if (!colour) throw new Error(`Unknown palette token ${token}`);
  return colour.hex;
}

/**
 * Colour pairs the UI actually uses, with the WCAG 2.2 minimum each must meet:
 * 4.5 for body text, 3 for large text and for non-text parts (borders, focus rings).
 */
export const contrastPairs: readonly {
  fg: PaletteToken;
  bg: PaletteToken;
  use: string;
  min: 3 | 4.5;
}[] = [
  { fg: "night-950", bg: "snow-50", use: "Body text on the page", min: 4.5 },
  { fg: "night-600", bg: "snow-50", use: "Links and secondary text", min: 4.5 },
  { fg: "wood-700", bg: "snow-50", use: "Hints and muted text", min: 4.5 },
  { fg: "wine-700", bg: "snow-50", use: "Error messages", min: 4.5 },
  { fg: "fir-800", bg: "snow-50", use: "Success messages", min: 4.5 },
  { fg: "night-950", bg: "snow-200", use: "Text on snow panels", min: 4.5 },
  // Shaded sections carry snowflakes in snow-50: text there must pass on snow-200 and snow-50.
  { fg: "wood-700", bg: "snow-200", use: "Hints and muted text on snow panels", min: 4.5 },
  { fg: "night-950", bg: "gold-500", use: "Primary button label", min: 4.5 },
  { fg: "night-950", bg: "gold-200", use: "Primary button label, hover", min: 4.5 },
  { fg: "snow-50", bg: "wood-700", use: "Plank button label", min: 4.5 },
  { fg: "snow-50", bg: "wood-900", use: "Plank button label, hover", min: 4.5 },
  { fg: "snow-50", bg: "wine-700", use: "Danger button label", min: 4.5 },
  { fg: "snow-50", bg: "wine-500", use: "Danger button label, hover", min: 4.5 },
  { fg: "night-600", bg: "snow-200", use: "Disabled label (kept readable)", min: 4.5 },
  { fg: "snow-50", bg: "night-800", use: "Text on night surfaces", min: 4.5 },
  { fg: "gold-200", bg: "night-800", use: "Glowing display text on night", min: 4.5 },
  { fg: "night-950", bg: "wood-300", use: "Text on sunlit wood", min: 4.5 },
  { fg: "snow-50", bg: "fir-800", use: "Crafts chip label", min: 4.5 },
  { fg: "night-950", bg: "snow-50", use: "Focus outline on light surfaces", min: 3 },
  { fg: "gold-500", bg: "night-800", use: "Focus outline on night surfaces", min: 3 },
  { fg: "night-600", bg: "snow-50", use: "Input border", min: 3 },
  { fg: "wine-500", bg: "snow-50", use: "Error border", min: 3 },
];
