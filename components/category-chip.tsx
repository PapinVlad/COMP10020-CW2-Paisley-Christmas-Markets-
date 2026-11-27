import { categoryStyle, type StallCategory } from "@/lib/theme/categories";

/**
 * A stall's category as a small painted sign. The label is always written out,
 * so the category never depends on colour alone (WCAG 1.4.1). Pixelify stays at
 * 18 px or more: smaller, its capital C closes up and reads as O ("Orafts").
 */
export function CategoryChip({ category }: { category: StallCategory }) {
  const style = categoryStyle[category];
  return (
    <span
      className="px-frame inline-block px-2 py-1 font-pixel text-lg leading-none text-snow-50"
      style={{ background: `var(--${style.chip})`, ["--frame" as string]: `var(--${style.chip})`, ["--fw" as string]: "2px" }}
    >
      {style.label}
    </span>
  );
}
