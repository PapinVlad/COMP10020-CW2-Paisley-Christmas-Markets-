import type { PaletteToken } from "@/lib/theme/palette";

export const stallCategories = ["food", "drinks", "crafts", "gifts"] as const;
export type StallCategory = (typeof stallCategories)[number];

/**
 * How each stall category is shown. The label is always printed, so the
 * category never depends on colour alone (WCAG 1.4.1).
 * `chip` is the label background (snow text on it passes AA);
 * `roof` is the canopy colour of the hut sprite.
 */
export const categoryStyle: Record<StallCategory, { label: string; chip: PaletteToken; roof: PaletteToken }> = {
  food: { label: "Food", chip: "wood-700", roof: "wood-500" },
  drinks: { label: "Drinks", chip: "wine-700", roof: "wine-500" },
  crafts: { label: "Crafts", chip: "fir-800", roof: "fir-500" },
  gifts: { label: "Gifts", chip: "night-600", roof: "night-600" },
};
