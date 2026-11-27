/*
 * Stall directory filter and search. Pure, so the map and the list use the
 * same rule and the unit tests pin it down.
 *
 * Search is forgiving: case and accents do not matter ("gluhwein" finds
 * "Glühwein", "STOLLEN" finds "Stollen"), every word must match somewhere
 * (name, category, products or description), and extra spaces are ignored.
 */
import type { PlotWithStall } from "@/lib/data/types";
import { categoryStyle, stallCategories, type StallCategory } from "@/lib/theme/categories";

export type StallFilter = { category: StallCategory | "all"; query: string };
export const noFilter: StallFilter = { category: "all", query: "" };

/** Lower case, accents stripped, ß as ss, runs of space collapsed. */
export function normalise(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/ß/g, "ss")
    .replace(/\s+/g, " ")
    .trim();
}

/** The words of a query, normalised. An empty or blank query has none. */
export function queryWords(query: string): string[] {
  const q = normalise(query);
  return q ? q.split(" ") : [];
}

type Stall = NonNullable<PlotWithStall["stall"]>;
/** A plot that has a stall on it. */
export type StallPlot = PlotWithStall & { stall: Stall };

function haystack(stall: Stall): string {
  return normalise([stall.name, categoryStyle[stall.category].label, ...stall.products, stall.description].join(" "));
}

export function stallMatches(stall: Stall, filter: StallFilter): boolean {
  if (filter.category !== "all" && stall.category !== filter.category) return false;
  const words = queryWords(filter.query);
  if (!words.length) return true;
  const text = haystack(stall);
  return words.every((w) => text.includes(w));
}

/** True when the visitor has narrowed the directory at all. */
export function isFiltering(filter: StallFilter): boolean {
  return filter.category !== "all" || queryWords(filter.query).length > 0;
}

export type DirectoryResult = {
  /** Plots whose stall matches, in map order. */
  matches: StallPlot[];
  /** Ids of matching plots, for dimming everything else on the map. */
  matchIds: Set<string>;
  /** Stalls per category for the current search (category choice ignored), so each option shows what it would give. */
  counts: Record<StallCategory | "all", number>;
};

export function filterDirectory(plots: PlotWithStall[], filter: StallFilter): DirectoryResult {
  const withStall = plots.filter((p): p is StallPlot => p.stall !== null);
  const matches = withStall.filter((p) => stallMatches(p.stall, filter));

  const searchOnly = { category: "all" as const, query: filter.query };
  const searched = withStall.filter((p) => stallMatches(p.stall, searchOnly));
  const counts = { all: searched.length } as DirectoryResult["counts"];
  for (const c of stallCategories) counts[c] = searched.filter((p) => p.stall.category === c).length;

  return { matches, matchIds: new Set(matches.map((p) => p.id)), counts };
}

/** The sentence announced after each change, e.g. `2 drinks stalls match “glühwein”`. */
export function resultSummary(count: number, filter: StallFilter): string {
  const kind = filter.category === "all" ? "" : `${categoryStyle[filter.category].label.toLowerCase()} `;
  const noun = count === 1 ? "stall" : "stalls";
  const q = filter.query.trim().replace(/\s+/g, " ");
  if (!isFiltering(filter)) return `${count} ${noun}`;
  const verb = count === 1 ? "matches" : "match";
  if (count === 0) return q ? `No ${kind}stalls match “${q}”` : `No ${kind}stalls this season`;
  return q ? `${count} ${kind}${noun} ${verb} “${q}”` : `${count} ${kind}${noun}`;
}
