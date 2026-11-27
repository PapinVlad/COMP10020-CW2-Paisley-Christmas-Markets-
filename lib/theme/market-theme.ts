import type { CSSProperties } from "react";
import type { MarketTheme } from "@/lib/data/schemas";

/**
 * Turns a market's palette overrides into CSS custom properties.
 * Set on the market's wrapper element, they recolour every component below it,
 * because components only ever use the palette tokens.
 */
export function themeStyle(theme: MarketTheme): CSSProperties {
  const style: Record<string, string> = {};
  for (const [token, hex] of Object.entries(theme.palette)) {
    if (hex) style[`--${token}`] = hex;
  }
  return style as CSSProperties;
}
