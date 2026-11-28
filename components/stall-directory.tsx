"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FreePlotLinks } from "@/components/free-plot-links";
import { MapView, ViewToggle } from "@/components/market-map";
import { useLivePlots } from "@/components/map/use-live-plots";
import { StallCard } from "@/components/stall-card";
import { Num } from "@/components/ui/num";
import { TextField } from "@/components/ui/text-field";
import type { PlotWithStall } from "@/lib/data/types";
import { marketPaths } from "@/lib/site";
import { filterDirectory, isFiltering, noFilter, resultSummary, type StallFilter } from "@/lib/stalls/filter";
import { categoryStyle, stallCategories } from "@/lib/theme/categories";

type StallDirectoryProps = {
  marketSlug: string;
  /** The market's database id, to receive live changes. */
  marketId: string;
  cols: number;
  rows: number;
  plots: PlotWithStall[];
};

/**
 * Every stall at the market, as the map or as a list, narrowed by category
 * and a forgiving search. One filter drives both views: on the map the huts
 * that do not match fade back in place; the list shows only the matches.
 */
export function StallDirectory({ marketSlug, marketId, cols, rows, plots: initialPlots }: StallDirectoryProps) {
  const { plots, announcement, live } = useLivePlots(initialPlots, marketId);
  const [view, setView] = useState<"map" | "list">("map");
  const [filter, setFilter] = useState<StallFilter>(noFilter);
  const result = useMemo(() => filterDirectory(plots, filter), [plots, filter]);
  const filtering = isFiltering(filter);
  const free = plots.filter((p) => p.status === "free");
  const paths = marketPaths(marketSlug);
  const summary = resultSummary(result.matches.length, filter);
  const empty = result.matches.length === 0;

  return (
    <div className="flex flex-col gap-8" data-live={live ? "on" : "off"}>
      {/* What changed live (Realtime), for screen readers; the map itself shows it. */}
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <form role="search" aria-label="Find a stall" onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-5">
        <TextField
          label="Search stalls"
          hint="A stall, a food or a gift: “Glühwein”, “Stollen”, “candles”."
          type="search"
          autoComplete="off"
          enterKeyHint="search"
          value={filter.query}
          onChange={(e) => setFilter((f) => ({ ...f, query: e.target.value }))}
          className="max-w-md"
        />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-pixel text-lg">Category</legend>
          <div className="flex flex-wrap gap-2">
            {(["all", ...stallCategories] as const).map((c) => (
              <label key={c} className={`btn chip-radio ${filter.category === c ? "" : "btn-plank"}`}>
                <input
                  type="radio"
                  name="category"
                  value={c}
                  checked={filter.category === c}
                  aria-label={`${c === "all" ? "All" : categoryStyle[c].label}, ${result.counts[c]} ${result.counts[c] === 1 ? "stall" : "stalls"}`}
                  onChange={() => setFilter((f) => ({ ...f, category: c }))}
                  className="sr-only"
                />
                {c === "all" ? "All" : categoryStyle[c].label}
                <span className="chip-count">{result.counts[c]}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </form>

      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <ViewToggle view={view} onChange={setView} />
          <p role="status" className="text-lg font-bold">
            {summary}
          </p>
          {filtering ? (
            <button type="button" onClick={() => setFilter(noFilter)} className="min-h-11 px-1 text-base underline underline-offset-4">
              Show all stalls
            </button>
          ) : null}
        </div>

        <h2 className="sr-only">{view === "map" ? "Stalls on the map" : "Stalls in a list"}</h2>

        {empty && filtering ? (
          <p className="max-w-prose">
            Nothing here yet for that. Try a shorter word, another category, or{" "}
            <button type="button" onClick={() => setFilter(noFilter)} className="underline underline-offset-4">
              show all stalls
            </button>
            .
          </p>
        ) : null}

        {view === "map" ? (
          <>
            <p className="text-base text-wood-700 sm:hidden">Swipe sideways to see the whole market, or switch to the list.</p>
            <MapView marketSlug={marketSlug} cols={cols} rows={rows} plots={plots} matches={filtering ? result.matchIds : null} />
          </>
        ) : (
          <>
            {result.matches.length ? (
              <ul className="grid gap-6 md:grid-cols-2" aria-label="Stalls">
                {result.matches.map(({ id, code, stall }) => (
                  <li key={id} className="flex">
                    <StallCard
                      name={stall.name}
                      plotCode={code}
                      category={stall.category}
                      description={stall.description}
                      products={stall.products}
                      href={paths.stall(stall.slug)}
                    />
                  </li>
                ))}
              </ul>
            ) : null}
            {!filtering && free.length ? <FreePlots codes={free.map((p) => p.code)} marketSlug={marketSlug} /> : null}
          </>
        )}
      </div>
    </div>
  );
}

/** The list's mirror of the map's free plots: one claim link per plot. */
function FreePlots({ codes, marketSlug }: { codes: string[]; marketSlug: string }) {
  const paths = marketPaths(marketSlug);
  return (
    <section aria-labelledby="free-plots-title" className="mt-4 flex flex-col gap-3 border-4 border-dashed border-frost-400 bg-snow-200 p-5">
      <h3 id="free-plots-title" className="font-pixel text-2xl leading-tight">
        <Num>{codes.length}</Num> {codes.length === 1 ? "plot is" : "plots are"} still free
      </h3>
      <p className="max-w-prose">
        Are you a trader? Claim a spot for the season, or read{" "}
        <Link href={paths.traders} className="underline underline-offset-4">
          what trading here involves
        </Link>
        .
      </p>
      <FreePlotLinks codes={codes} marketSlug={marketSlug} />
    </section>
  );
}
