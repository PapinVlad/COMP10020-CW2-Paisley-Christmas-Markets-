"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { CategoryChip } from "@/components/category-chip";
import { MapWalkers } from "@/components/map-walkers";
import { useLivePlots } from "@/components/map/use-live-plots";
import { ButtonLink } from "@/components/ui/button";
import { Num } from "@/components/ui/num";
import type { PlotWithStall } from "@/lib/data/types";
import { layoutMap } from "@/lib/map/layout";
import { marketPaths } from "@/lib/site";
import { categoryStyle } from "@/lib/theme/categories";

type MarketMapProps = {
  marketSlug: string;
  /** The market's database id, to receive live changes. */
  marketId: string;
  cols: number;
  rows: number;
  plots: PlotWithStall[];
};

/** Accessible name of a plot button, e.g. "Plot A1: drinks, Hans’s Glühwein Hütte". */
export function plotLabel(plot: PlotWithStall): string {
  if (plot.stall) return `Plot ${plot.code}: ${categoryStyle[plot.stall.category].label.toLowerCase()}, ${plot.stall.name}`;
  if (plot.status === "free") return `Plot ${plot.code}: free, available to traders`;
  return `Plot ${plot.code}: not available`;
}

/**
 * The interactive pixel map with its list twin, as used on the home page.
 * Stalls are real <button>s in a CSS grid, so the map works by keyboard and
 * screen reader; the list view shows the same plots.
 */
export function MarketMap({ marketSlug, marketId, cols, rows, plots: initialPlots }: MarketMapProps) {
  const { plots, announcement, live } = useLivePlots(initialPlots, marketId);
  const [view, setView] = useState<"map" | "list">("map");
  const occupied = plots.filter((p) => p.stall);
  const free = plots.filter((p) => p.status === "free");

  // empty state: a market whose map has not been laid out yet
  if (plots.length === 0) {
    return (
      <p className="max-w-prose" data-live={live ? "on" : "off"}>
        The map of the market is still being laid out. Stalls and free plots appear here as soon as the organiser adds them.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6" data-live={live ? "on" : "off"}>
      {/* What changed live (Realtime), for screen readers; the map itself shows it. */}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <ViewToggle view={view} onChange={setView} />
        <p className="text-base text-wood-700">
          {occupied.length} stalls · {free.length} free plots
        </p>
      </div>

      {view === "map" ? (
        <>
          <p className="-mt-3 text-base text-wood-700 sm:hidden">
            Swipe sideways to see the whole market, or switch to the list.
          </p>
          <MapView marketSlug={marketSlug} cols={cols} rows={rows} plots={plots} />
        </>
      ) : (
        <PlotList plots={plots} marketSlug={marketSlug} />
      )}
    </div>
  );
}

/** Map or list: two pressed-state buttons, so the current view is announced. */
export function ViewToggle({ view, onChange }: { view: "map" | "list"; onChange: (v: "map" | "list") => void }) {
  return (
    <div role="group" aria-label="View the market as" className="flex flex-wrap items-center gap-2">
      {(["map", "list"] as const).map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={view === v}
          onClick={() => onChange(v)}
          className={`btn ${view === v ? "" : "btn-plank"}`}
        >
          {v === "map" ? "Map" : "List"}
        </button>
      ))}
    </div>
  );
}

type MapViewProps = Omit<MarketMapProps, "marketId"> & {
  /** When set, plots outside it are dimmed (the stall directory's filter). */
  matches?: Set<string> | null;
};

/**
 * The map itself, its key and the plot dialog. Trees, ground, twinkling lights
 * and walking visitors are decoration (aria-hidden).
 */
export function MapView({ marketSlug, cols, rows, plots, matches = null }: MapViewProps) {
  const [selected, setSelected] = useState<PlotWithStall | null>(null);
  // the last opened plot, and a counter so a second click on it plays the sparkle again
  const [burst, setBurst] = useState<{ plot: PlotWithStall; n: number } | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const grid = useMemo(() => layoutMap({ cols, rows }, plots), [cols, rows, plots]);
  const paths = marketPaths(marketSlug);

  const open = (plot: PlotWithStall) => {
    setBurst((b) => ({ plot, n: (b?.n ?? 0) + 1 }));
    setSelected(plot);
    dialogRef.current?.showModal();
  };
  const dim = (plot: PlotWithStall) => (matches && !matches.has(plot.id) ? "" : undefined);

  return (
    <>
      <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
        <div
          className="market-map min-w-0 overflow-x-auto pb-2"
          role="region"
          aria-label="Market map. Each hut is a button; free plots can be claimed by traders."
          style={{ ["--cols" as string]: cols, ["--rows" as string]: rows }}
        >
          <div className="relative w-max">
            {/* Ground */}
            <div className="map-grid" aria-hidden="true">
              {grid.flat().map((cell) => (
                <div key={`${cell.col},${cell.row}`} className="map-ground" data-ground={cell.ground} />
              ))}
            </div>
            {/* Trees and plots, drawn back to front so lower rows overlap upper ones */}
            <div className="map-grid absolute inset-0">
              {grid.flat().filter((c) => c.tree).map((cell) => (
                <div
                  key={`tree-${cell.col},${cell.row}`}
                  aria-hidden="true"
                  className="map-tree"
                  style={{ gridColumn: cell.col + 1, gridRow: cell.row + 1, zIndex: cell.row * 2 }}
                />
              ))}
              {plots.map((plot) =>
                plot.status === "unavailable" ? (
                    <span
                      key={plot.id}
                      role="img"
                      aria-label={plotLabel(plot)}
                      className="map-plot"
                      data-kind="unavailable"
                      data-dim={dim(plot)}
                      style={{
                        gridColumn: `${plot.col + 1} / span ${plot.width}`,
                        gridRow: `${plot.row + 1} / span ${plot.height}`,
                        zIndex: plot.row * 2 + 1,
                      }}
                    />
                  ) : (
                    <button
                      key={plot.id}
                      type="button"
                      aria-label={plotLabel(plot)}
                      aria-haspopup="dialog"
                      onClick={() => open(plot)}
                      className="map-plot"
                      data-kind={plot.stall ? "stall" : "free"}
                      data-category={plot.stall?.category}
                      data-name={plot.stall ? plot.stall.name : `${plot.code}: free`}
                      id={`plot-${plot.code}`}
                      data-dim={dim(plot)}
                      style={{
                        gridColumn: `${plot.col + 1} / span ${plot.width}`,
                        gridRow: `${plot.row + 1} / span ${plot.height}`,
                        zIndex: plot.row * 2 + 1,
                      }}
                    />
                  ),
              )}
              {burst ? (
                <span
                  key={burst.n}
                  aria-hidden="true"
                  className="map-sparkle"
                  style={{
                    gridColumn: `${burst.plot.col + 1} / span ${burst.plot.width}`,
                    gridRow: `${burst.plot.row + 1} / span ${burst.plot.height}`,
                    zIndex: rows * 2 + 2,
                  }}
                />
              ) : null}
            </div>
            {/* Visitors strolling the paths: decoration above the huts, never in the way of a click */}
            <MapWalkers grid={grid} />
          </div>
        </div>
        <MapKey />
      </div>
      <dialog
        ref={dialogRef}
        aria-labelledby="plot-dialog-title"
        onClose={() => setSelected(null)}
        className="plot-dialog px-frame m-auto w-[min(32rem,calc(100vw-2rem))] bg-snow-50 p-0 text-night-950"
      >
        {selected ? (
          <div className="flex flex-col gap-4 p-6">
            {selected.stall ? (
              <>
                <div
                  aria-hidden="true"
                  className="canopy-stripes -mx-6 -mt-6 h-3"
                  style={{ ["--stripe" as string]: `var(--${categoryStyle[selected.stall.category].roof})` }}
                />
                <h2 id="plot-dialog-title" className="font-pixel text-2xl leading-tight">
                  {selected.stall.name}
                </h2>
                <p className="flex flex-wrap items-center gap-2 text-base">
                  <CategoryChip category={selected.stall.category} />
                  <span className="text-wood-700">Plot {selected.code}</span>
                </p>
                <p>{selected.stall.description}</p>
                <div>
                  <h3 className="font-pixel text-lg">On the counter</h3>
                  <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                    {selected.stall.products.map((p) => (
                      <li key={p} className="flex items-center gap-2">
                        <span aria-hidden="true" className="inline-block size-2 bg-gold-500" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex flex-wrap gap-3">
                  {/* close the modal first: Next keeps the previous page in the DOM, and an open modal would make the next page inert */}
                  <ButtonLink href={paths.stall(selected.stall.slug)} variant="plank" onClick={() => dialogRef.current?.close()}>
                    Stall page
                  </ButtonLink>
                  <CloseButton onClose={() => dialogRef.current?.close()} />
                </div>
              </>
            ) : (
              <>
                <h2 id="plot-dialog-title" className="font-pixel text-2xl leading-tight">
                  Plot <Num>{selected.code}</Num> is free
                </h2>
                <p>Not taken yet. Are you a trader? Claim this spot for the season.</p>
                <div className="flex flex-wrap gap-3">
                  <ButtonLink href={paths.apply(selected.code)} onClick={() => dialogRef.current?.close()}>
                    Claim plot <Num>{selected.code}</Num>
                  </ButtonLink>
                  <CloseButton onClose={() => dialogRef.current?.close()} />
                </div>
              </>
            )}
          </div>
        ) : null}
      </dialog>
    </>
  );
}

/** What the map's pictures mean. The category is always named, never shown by colour alone. */
function MapKey() {
  const categories = Object.entries(categoryStyle) as [keyof typeof categoryStyle, (typeof categoryStyle)[keyof typeof categoryStyle]][];
  return (
    <div className="flex flex-col gap-3">
      <h3 className="font-pixel text-xl">Map key</h3>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-1">
        {categories.map(([key, style]) => (
          <li key={key} className="flex items-center gap-3">
            <span aria-hidden="true" className="map-key-sprite" data-category={key} />
            {style.label}
          </li>
        ))}
        <li className="flex items-center gap-3">
          <span aria-hidden="true" className="map-key-sprite" data-kind="free" />
          Free plot
        </li>
        <li className="flex items-center gap-3">
          <span aria-hidden="true" className="map-key-sprite opacity-45" data-kind="free" />
          Not available
        </li>
      </ul>
    </div>
  );
}

function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button type="button" onClick={onClose} className="btn btn-plank">
      Close
    </button>
  );
}

/** The same plots as a list: the accessible mirror of the map. */
function PlotList({ plots, marketSlug }: { plots: PlotWithStall[]; marketSlug: string }) {
  const paths = marketPaths(marketSlug);
  return (
    <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2" aria-label="Plots">
      {plots.map((plot) => (
        <li key={plot.id} className="flex items-start gap-3 border-b-2 border-snow-200 pb-4">
          <span className="w-10 shrink-0 text-lg font-bold text-wood-700">{plot.code}</span>
          {plot.stall ? (
            <div className="flex flex-col gap-1">
              <Link href={paths.stall(plot.stall.slug)} className="font-pixel text-lg underline underline-offset-4">
                {plot.stall.name}
              </Link>
              <span className="flex flex-wrap items-center gap-2 text-base">
                <CategoryChip category={plot.stall.category} />
                <span className="text-wood-700">{plot.stall.products.join(", ")}</span>
              </span>
            </div>
          ) : plot.status === "free" ? (
            <div className="flex flex-col gap-1">
              <span className="font-pixel text-lg">Free plot</span>
              <Link href={paths.apply(plot.code)} className="text-base underline underline-offset-4">
                Claim plot {plot.code}
              </Link>
            </div>
          ) : (
            <span className="text-wood-700">Not available this season</span>
          )}
        </li>
      ))}
    </ul>
  );
}
