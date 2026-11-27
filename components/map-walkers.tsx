"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import type { Cell } from "@/lib/map/layout";
import { planWalkers, walkerCss, walkKeyframes } from "@/lib/map/walkers";
import { sprites } from "@/lib/sprites";

/**
 * Visitors (and Father Christmas) strolling along the market's paths.
 * Pure decoration: aria-hidden, never takes a click (pointer-events: none),
 * moves only under prefers-reduced-motion: no-preference, stops when the
 * "Pause animations" toggle is on, and pauses while the map is off screen.
 * Under reduced motion every walker stands still at the start of its route.
 */
export function MapWalkers({ grid }: { grid: Cell[][] }) {
  const prefix = useId();
  const layerRef = useRef<HTMLDivElement>(null);
  const walkers = useMemo(() => planWalkers(grid), [grid]);
  const styled = useMemo(() => walkers.map((w) => ({ walker: w, ...walkerCss(prefix, w) })), [walkers, prefix]);

  // No work for the browser while nobody can see the map.
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      layer.toggleAttribute("data-offscreen", !entry.isIntersecting);
    });
    observer.observe(layer);
    return () => observer.disconnect();
  }, []);

  if (!walkers.length) return null;

  return (
    <div ref={layerRef} className="map-walkers" aria-hidden="true" data-testid="map-walkers">
      <style>{styled.map((s) => s.css).join("")}</style>
      {styled.map(({ walker, route, face }) => {
        const start = walker.waypoints[0];
        const facing = walkKeyframes(walker.waypoints)[0].facing;
        return (
          <div
            key={walker.id}
            className="walker"
            data-walker={walker.id}
            style={{
              ["--route" as string]: route,
              ["--face" as string]: face,
              ["--dur" as string]: `${walker.durationMs}ms`,
              ["--delay" as string]: `${walker.delayMs}ms`,
              transform: `translate(calc(var(--tile) * ${start.col}), calc(var(--tile) * ${start.row}))`,
            }}
          >
            <div className="walker-face" style={{ transform: `scaleX(${facing})` }}>
              {/* A sprite sheet stepping through 4 frames behind a one-frame window, not a scrolling
                  marquee: the detector's "marquee" rule is waived here on purpose (DECISIONS.md). */}
              <div
                className="walker-strip"
                data-impeccable-ignore="marquee"
                style={{ backgroundImage: `url(${sprites[walker.sprite].src})` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
