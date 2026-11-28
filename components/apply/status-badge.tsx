import { statusText } from "@/lib/applications/format";
import type { ApplicationStatus } from "@/lib/applications/schema";

const tone: Record<ApplicationStatus, string> = {
  pending: "bg-gold-200 text-night-950",
  approved: "bg-fir-800 text-snow-50",
  rejected: "bg-wine-700 text-snow-50",
  withdrawn: "bg-snow-200 text-night-950",
};

/** 8×8 pixel glyph per status, so the status never depends on colour alone (WCAG 1.4.1). */
const glyph: Record<ApplicationStatus, string[]> = {
  pending: ["..XXXX..", ".X....X.", "X..X...X", "X..X...X", "X..XXX.X", "X......X", ".X....X.", "..XXXX.."],
  approved: [".......X", "......XX", "X....XX.", "XX..XX..", ".XXXX...", "..XX....", "........", "........"],
  rejected: ["X......X", "XX....XX", ".XX..XX.", "..XXXX..", "..XXXX..", ".XX..XX.", "XX....XX", "X......X"],
  withdrawn: ["........", "........", "........", "XXXXXXXX", "XXXXXXXX", "........", "........", "........"],
};

/** The status of an application as a small sign: a glyph and a word. */
export function StatusBadge({ status }: { status: ApplicationStatus }) {
  return (
    <span className={`inline-flex items-center gap-2 px-2.5 py-1 text-base font-bold ${tone[status]}`}>
      <svg viewBox="0 0 8 8" width={14} height={14} shapeRendering="crispEdges" aria-hidden="true" className="shrink-0">
        {glyph[status].flatMap((row, y) =>
          [...row].map((c, x) => (c === "X" ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="currentColor" /> : null)),
        )}
      </svg>
      {statusText[status].label}
    </span>
  );
}
