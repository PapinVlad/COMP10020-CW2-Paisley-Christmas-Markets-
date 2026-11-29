import type { CSSProperties } from "react";
import {
  HOUSE_TILE_H,
  HOUSE_TILE_W,
  MOON_SIZE,
  SKYLINE_H,
  SKYLINE_W,
  STARS,
  houseTile,
  moon,
  skyline,
  wheelCabins,
} from "@/lib/hero/night-scene";
import type { PixelCanvas } from "@/lib/hero/pixel-canvas";
import { SLEIGH_H, SLEIGH_W, sleighFrame } from "@/lib/hero/sleigh";

// Built once per server process: the art is fixed, only the theme tokens change.
const TILE = houseTile().paths();
const SKYLINE = skyline().paths();
const MOON = moon().paths();
const CABINS = wheelCabins();
const SLEIGH = { stretched: sleighFrame("stretched").paths(), tucked: sleighFrame("tucked").paths() };

function Paths({ paths }: { paths: ReturnType<PixelCanvas["paths"]> }) {
  return paths.map(({ token, d }) => <path key={token} d={d} style={{ fill: `var(--${token})` }} />);
}

/**
 * The sky behind the hero: stars at the sides, a moon beside the arch and a
 * distant town along the bottom edge, drawn at the arch's whole-number scale.
 * It sits under the falling snow and under the arch, text and buttons.
 * Purely decorative: hidden from assistive technology and from the pointer.
 * A few stars and the Ferris wheel's lights move, and every 20 seconds a sleigh
 * takes off from behind the town and crosses the moon; all of it stops for the
 * Pause button, and the sleigh is not there at all for reduced motion
 * (CSS in app/globals.css, "Hero night scene").
 */
export function NightScene() {
  return (
    <div aria-hidden="true" data-testid="night-scene" className="night-scene pointer-events-none absolute inset-0">
      {STARS.map((s, i) =>
        s.kind === "dot" ? (
          <span key={i} className="night-star-dot" style={{ left: `${s.left}%`, top: `${s.top}%` }} />
        ) : (
          <svg
            key={i}
            className="night-star"
            viewBox="0 0 3 3"
            shapeRendering="crispEdges"
            focusable="false"
            style={{ left: `${s.left}%`, top: `${s.top}%`, ["--i" as string]: s.twinkle ?? 0 } as CSSProperties}
          >
            <rect x={1} y={1} width={1} height={1} style={{ fill: "var(--snow-50)" }} />
            <path className={s.twinkle === undefined ? "night-star-arms" : "night-star-arms night-twinkle"} d="M1 0h1v1h-1zM0 1h1v1h-1zM2 1h1v1h-1zM1 2h1v1h-1z" />
          </svg>
        ),
      )}

      <svg className="night-moon" viewBox={`0 0 ${MOON_SIZE} ${MOON_SIZE}`} shapeRendering="crispEdges" focusable="false">
        <Paths paths={MOON} />
      </svg>

      {/* Before the town, so the houses hide the sleigh until it rises above the roofs. */}
      <svg className="night-sleigh" viewBox={`0 0 ${SLEIGH_W} ${SLEIGH_H}`} shapeRendering="crispEdges" focusable="false">
        <g className="sleigh-frame-a">
          <Paths paths={SLEIGH.stretched} />
        </g>
        <g className="sleigh-frame-b">
          <Paths paths={SLEIGH.tucked} />
        </g>
      </svg>

      <svg className="night-skyline" viewBox={`0 0 ${SKYLINE_W} ${SKYLINE_H}`} shapeRendering="crispEdges" focusable="false">
        <defs>
          <pattern id="night-houses" width={HOUSE_TILE_W} height={HOUSE_TILE_H} patternUnits="userSpaceOnUse" y={SKYLINE_H - HOUSE_TILE_H}>
            <Paths paths={TILE} />
          </pattern>
        </defs>
        <rect x={0} y={SKYLINE_H - HOUSE_TILE_H} width={SKYLINE_W} height={HOUSE_TILE_H} fill="url(#night-houses)" />
        <Paths paths={SKYLINE} />
        {CABINS.map((c, i) => (
          <rect key={i} className="wheel-light" x={c.x} y={c.y} width={2} height={2} style={{ ["--i" as string]: i } as CSSProperties} />
        ))}
      </svg>
    </div>
  );
}
