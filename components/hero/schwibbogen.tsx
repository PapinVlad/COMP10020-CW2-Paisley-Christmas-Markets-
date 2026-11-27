/*
 * A Schwibbogen: the wooden candle arch of the Erzgebirge, Dresden's Christmas
 * symbol. Drawn pixel by pixel (144×88 art pixels) and scaled by a whole number
 * with the Santa standing inside it. Rows are run-length merged into rects to
 * keep the SVG small. Decorative only.
 */

export const ARCH_W = 144;
export const ARCH_H = 88;
const CX = 72;
const BASE = 86; // y of the arch's feet
const R_OUT = 70;
const R_IN = 64;

type Px = { x: number; y: number; c: string };

function archPixels(): Px[] {
  const px: Px[] = [];
  for (let y = 0; y < ARCH_H; y++) {
    for (let x = 0; x < ARCH_W; x++) {
      const dx = x + 0.5 - CX;
      const dy = Math.min(0, y + 0.5 - BASE + 2); // straight legs below the springing line
      const d = Math.hypot(dx, dy);
      if (y > BASE + 1) continue;
      if (d >= R_OUT || d < R_IN) continue;
      const depth = R_OUT - d; // 0 at the outside edge, 6 at the inside
      let c = "var(--wood-700)";
      if (depth < 1) c = "var(--night-950)"; // outline
      else if (depth < 2) c = "var(--wood-500)"; // lit outer edge
      else if (depth >= R_OUT - R_IN - 1) c = "var(--wood-900)"; // shaded inner edge
      // carved notches along the middle of the band
      if (depth >= 3 && depth < 4 && Math.round(Math.atan2(-dy, dx) * 18) % 2 === 0) c = "var(--wood-900)";
      px.push({ x, y, c });
    }
  }
  // seven candles standing on the arch
  for (const deg of [166, 142, 118, 90, 62, 38, 14]) {
    const a = (deg * Math.PI) / 180;
    const bx = Math.round(CX + (R_OUT - 1.5) * Math.cos(a));
    const by = Math.round(BASE - 2 - (R_OUT - 1.5) * Math.sin(a));
    for (let y = by - 6; y < by; y++) {
      px.push({ x: bx - 1, y, c: "var(--snow-50)" });
      px.push({ x: bx, y, c: "var(--snow-200)" });
    }
    px.push({ x: bx - 1, y: by - 9, c: "var(--gold-500)" });
    px.push({ x: bx, y: by - 9, c: "var(--gold-500)" });
    px.push({ x: bx - 1, y: by - 8, c: "var(--gold-200)" });
    px.push({ x: bx, y: by - 8, c: "var(--gold-500)" });
    px.push({ x: bx - 1, y: by - 7, c: "var(--gold-500)" });
    px.push({ x: bx, y: by - 10, c: "var(--gold-200)" });
  }
  return px;
}

/** Merge horizontal runs of one colour into single rects. */
function runs(px: Px[]) {
  const byPos = new Map<string, string>();
  for (const p of px) if (p.y >= 0 && p.x >= 0) byPos.set(`${p.x},${p.y}`, p.c);
  const out: { x: number; y: number; w: number; c: string }[] = [];
  for (let y = 0; y < ARCH_H; y++) {
    let x = 0;
    while (x < ARCH_W) {
      const c = byPos.get(`${x},${y}`);
      if (!c) {
        x++;
        continue;
      }
      let w = 1;
      while (byPos.get(`${x + w},${y}`) === c) w++;
      out.push({ x, y, w, c });
      x += w;
    }
  }
  return out;
}

const RECTS = runs(archPixels());

export function Schwibbogen({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${ARCH_W} ${ARCH_H}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {RECTS.map((r) => (
        <rect key={`${r.x},${r.y}`} x={r.x} y={r.y} width={r.w} height={1} style={{ fill: r.c }} />
      ))}
    </svg>
  );
}
