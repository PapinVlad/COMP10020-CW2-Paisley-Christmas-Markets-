import type { CSSProperties } from "react";

/**
 * The four bulb colours, in the order they hang: red, gold, green, white.
 * Each is a lit/dim pair of palette tokens, so a market theme recolours them.
 * Exported for the unit test that keeps the order and the token names honest.
 */
export const GARLAND_BULBS = [
  { name: "red", on: "wine-500", off: "wine-700" },
  { name: "gold", on: "gold-200", off: "gold-500" },
  { name: "green", on: "fir-500", off: "fir-800" },
  { name: "white", on: "snow-50", off: "frost-400" },
] as const;

/** Art pixels between bulbs: taut in the header, spread out along a swag. */
const PITCH = { straight: 8, swag: 16 } as const;

/** Swag: one span between two hooks (one bulb of each colour), and how far it sags. */
export const SWAG_SPAN = GARLAND_BULBS.length * PITCH.swag;
export const SWAG_SAG = 8;

/** The swag's wire: hooked at both ends of a span, sagging in a parabola between them. */
export function swagWireY(x: number): number {
  const t = (x - SWAG_SPAN / 2) / (SWAG_SPAN / 2);
  return Math.round(SWAG_SAG * (1 - t * t));
}

type Variant = "straight" | "swag";

/**
 * A row of string lights: bulbs hanging from a dark wire, one tile (four bulbs:
 * 32 art pixels straight, 64 as a swag) repeated across the width at ×3, so
 * pixels stay square and whole.
 * Neighbouring bulbs twinkle out of step (CSS, .garland-bulb-a/-b) unless the
 * visitor prefers reduced motion or has paused animations. Purely decorative.
 *
 * - "straight" (the header): a taut wire along a night band, with a lamp glow.
 * - "swag" (section dividers): the wire sags between hooks on the timber beam,
 *   and each bulb has a one-pixel outline with open corners (a round pixel bulb),
 *   so the white bulb still reads on snow.
 */
export function Garland({ id, variant = "straight", className = "" }: { id: string; variant?: Variant; className?: string }) {
  const s = 3; // one art pixel = 3 CSS pixels
  const swag = variant === "swag";
  const pitch = PITCH[variant];
  const tile = GARLAND_BULBS.length * pitch;
  const height = swag ? SWAG_SAG + 7 : 8; // art pixels: wire, cap, outline, bulb, outline
  const wire = (x: number) => (swag ? swagWireY(x) : 1);

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      shapeRendering="crispEdges"
      className={`${swag ? "garland-swag" : "garland"} w-full ${className}`}
      style={{ height: height * s }}
    >
      <defs>
        <pattern id={id} width={tile * s} height={height * s} patternUnits="userSpaceOnUse">
          {swag ? (
            Array.from({ length: tile }, (_, x) => (
              <rect key={x} x={x * s} y={wire(x) * s} width={s} height={s} style={{ fill: "var(--wood-900)" }} />
            ))
          ) : (
            <rect x={0} y={1 * s} width={tile * s} height={s} style={{ fill: "var(--wood-900)" }} />
          )}
          {GARLAND_BULBS.map((bulb, i) => {
            const x = i * pitch + pitch / 2 - 2; // bulb's left edge (4 wide, centred in its pitch)
            const y = wire(x + 2) + 2; // bulb's top: two pixels under the wire, below its cap
            const colours = { "--bulb-on": `var(--${bulb.on})`, "--bulb-off": `var(--${bulb.off})` } as CSSProperties;
            return (
              <g key={bulb.name}>
                {swag ? (
                  // outline: top, bottom, left, right; the corners stay open, so the bulb reads round
                  <path
                    d={`M${x * s} ${(y - 1) * s}h${4 * s}v${s}h${-4 * s}zM${x * s} ${(y + 3) * s}h${4 * s}v${s}h${-4 * s}zM${(x - 1) * s} ${y * s}h${s}v${3 * s}h${-s}zM${(x + 4) * s} ${y * s}h${s}v${3 * s}h${-s}z`}
                    style={{ fill: "var(--wood-900)" }}
                  />
                ) : null}
                <rect x={(x + 1) * s} y={(y - 1) * s} width={2 * s} height={s} style={{ fill: "var(--wood-900)" }} />
                <rect
                  className={`garland-bulb ${i % 2 === 0 ? "garland-bulb-a" : "garland-bulb-b"}`}
                  data-bulb={bulb.name}
                  x={x * s}
                  y={y * s}
                  width={4 * s}
                  height={3 * s}
                  style={colours}
                />
              </g>
            );
          })}
        </pattern>
      </defs>
      <rect width="100%" height={height * s} fill={`url(#${id})`} />
    </svg>
  );
}
