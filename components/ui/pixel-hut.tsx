import type { PaletteToken } from "@/lib/theme/palette";

/*
 * A 16×16 market hut drawn as pixels: striped cloth canopy, string lights,
 * dark interior, sunlit counter and plank walls. A placeholder until the real
 * sprites are made, but already in the final grid and palette.
 *
 * Legend: K outline · R canopy colour · S snow stripe · D dark timber ·
 * G string light · W timber · N interior · L counter
 */
const HUT = [
  "................",
  "..KKKKKKKKKKKK..",
  ".KRRSSRRSSRRSSK.",
  ".KRRSSRRSSRRSSK.",
  "KRRSSRRSSRRSSRRK",
  "KKKKKKKKKKKKKKKK",
  ".KDGDDGDDGDDGDK.",
  ".KWNNNNNNNNNNWK.",
  ".KWNNNNNNNNNNWK.",
  ".KLLLLLLLLLLLLK.",
  ".KWDWWDWWDWWDWK.",
  ".KWDWWDWWDWWDWK.",
  ".KWDWWDWWDWWDWK.",
  ".KKKKKKKKKKKKKK.",
  "................",
  "................",
];

type PixelHutProps = {
  /** Canopy colour; stripes alternate with snow, like Nuremberg's cloth roofs. */
  roof?: PaletteToken;
  /** Whole-number scale: 16 × scale CSS pixels. */
  scale?: number;
  className?: string;
};

export function PixelHut({ roof = "wine-500", scale = 4, className }: PixelHutProps) {
  const colours: Record<string, string> = {
    K: "var(--night-950)",
    R: `var(--${roof})`,
    S: "var(--snow-50)",
    D: "var(--wood-900)",
    G: "var(--gold-500)",
    W: "var(--wood-700)",
    N: "var(--night-800)",
    L: "var(--wood-300)",
  };
  const size = 16 * Math.max(1, Math.round(scale));

  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {HUT.flatMap((row, y) =>
        [...row].map((cell, x) =>
          cell === "." ? null : (
            <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} style={{ fill: colours[cell] }} />
          ),
        ),
      )}
    </svg>
  );
}
