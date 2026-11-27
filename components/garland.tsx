/**
 * A row of string lights: bulbs hanging from a dark wire. One 16×8 art-pixel
 * tile repeated across the width at ×3, so pixels stay square and whole.
 * The two bulbs in a tile swap brightness (CSS, .garland-twinkle) unless the
 * visitor prefers reduced motion. Purely decorative.
 */
export function Garland({ id, className = "" }: { id: string; className?: string }) {
  const s = 3; // one art pixel = 3 CSS pixels
  return (
    <svg aria-hidden="true" focusable="false" shapeRendering="crispEdges" className={`garland h-6 w-full ${className}`}>
      <defs>
        <pattern id={id} width={16 * s} height={8 * s} patternUnits="userSpaceOnUse">
          <rect x={0} y={1 * s} width={16 * s} height={s} style={{ fill: "var(--wood-900)" }} />
          <rect x={3 * s} y={2 * s} width={2 * s} height={s} style={{ fill: "var(--wood-900)" }} />
          <rect className="garland-bulb-a" x={2 * s} y={3 * s} width={4 * s} height={3 * s} />
          <rect x={3 * s} y={3 * s} width={s} height={s} style={{ fill: "var(--gold-200)" }} />
          <rect x={11 * s} y={2 * s} width={2 * s} height={s} style={{ fill: "var(--wood-900)" }} />
          <rect className="garland-bulb-b" x={10 * s} y={3 * s} width={4 * s} height={3 * s} />
        </pattern>
      </defs>
      <rect width="100%" height={8 * s} fill={`url(#${id})`} />
    </svg>
  );
}
