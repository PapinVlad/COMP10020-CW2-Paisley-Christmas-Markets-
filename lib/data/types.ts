import type { StallCategory } from "@/lib/theme/categories";
import type {
  EventRow,
  FaqRow,
  MarketRow,
  MarketTheme,
  OpeningHours,
  PlotRow,
  StallRow,
} from "@/lib/data/schemas";

/* Domain types: what pages and components work with (camelCase). */

export type Market = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  heroTitle: string;
  heroSubtitle: string;
  /** Paragraphs of the "About the market" section. */
  about: string[];
  highlights: { title: string; text: string }[];
  venueName: string;
  address: string;
  travelInfo: string;
  accessibilityInfo: string;
  startsOn: string;
  endsOn: string;
  timezone: string;
  openingHours: OpeningHours;
  theme: MarketTheme;
  map: { cols: number; rows: number };
  traderInfo: TraderInfo;
};

export type TraderInfo = {
  intro: string;
  reasons: { title: string; text: string }[];
  plotTypes: { name: string; size: string; fee: string; includes: string[] }[];
  rules: string[];
};

export type Plot = {
  id: string;
  marketId: string;
  code: string;
  col: number;
  row: number;
  width: number;
  height: number;
  status: "free" | "occupied" | "unavailable";
};

export type Stall = {
  id: string;
  marketId: string;
  plotId: string;
  slug: string;
  name: string;
  category: StallCategory;
  description: string;
  products: string[];
  imagePath: string | null;
};

export type Faq = {
  id: string;
  audience: "visitor" | "trader";
  question: string;
  answer: string;
  sortOrder: number;
  featured: boolean;
};

export type MarketEvent = {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  locationNote: string;
};

/** A plot together with the stall on it, if any: what the map and list views render. */
export type PlotWithStall = Plot & { stall: Stall | null };

export function toMarket(r: MarketRow): Market {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    tagline: r.tagline,
    description: r.description,
    heroTitle: r.hero_title,
    heroSubtitle: r.hero_subtitle,
    about: r.about
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean),
    highlights: r.highlights,
    venueName: r.venue_name,
    address: r.address,
    travelInfo: r.travel_info,
    accessibilityInfo: r.accessibility_info,
    startsOn: r.starts_on,
    endsOn: r.ends_on,
    timezone: r.timezone,
    openingHours: r.opening_hours,
    theme: r.theme,
    map: { cols: r.map_cols, rows: r.map_rows },
    traderInfo: {
      intro: r.trader_info.intro,
      reasons: r.trader_info.reasons,
      plotTypes: r.trader_info.plot_types,
      rules: r.trader_info.rules,
    },
  };
}

export function toPlot(r: PlotRow): Plot {
  return {
    id: r.id,
    marketId: r.market_id,
    code: r.code,
    col: r.col,
    row: r.row,
    width: r.width,
    height: r.height,
    status: r.status,
  };
}

export function toStall(r: StallRow): Stall {
  return {
    id: r.id,
    marketId: r.market_id,
    plotId: r.plot_id,
    slug: r.slug,
    name: r.name,
    category: r.category,
    description: r.description,
    products: r.products,
    imagePath: r.image_path,
  };
}

export function toFaq(r: FaqRow): Faq {
  return {
    id: r.id,
    audience: r.audience,
    question: r.question,
    answer: r.answer,
    sortOrder: r.sort_order,
    featured: r.featured,
  };
}

export function toEvent(r: EventRow): MarketEvent {
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    locationNote: r.location_note,
  };
}

/**
 * Joins plots with their stalls. A stall whose plot is missing, or a plot
 * marked occupied with no stall, means the data is inconsistent: fail loudly
 * rather than draw a wrong map.
 */
export function joinPlotsWithStalls(plots: Plot[], stalls: Stall[]): PlotWithStall[] {
  const byPlot = new Map<string, Stall>();
  for (const stall of stalls) {
    if (byPlot.has(stall.plotId)) throw new Error(`Plot ${stall.plotId} has more than one stall`);
    byPlot.set(stall.plotId, stall);
  }
  const plotIds = new Set(plots.map((p) => p.id));
  for (const stall of stalls) {
    if (!plotIds.has(stall.plotId)) throw new Error(`Stall ${stall.slug} points to an unknown plot`);
  }
  return plots
    .map((plot) => {
      const stall = byPlot.get(plot.id) ?? null;
      if (plot.status === "occupied" && !stall) throw new Error(`Plot ${plot.code} is occupied but has no stall`);
      if (plot.status !== "occupied" && stall) throw new Error(`Plot ${plot.code} has a stall but is ${plot.status}`);
      return { ...plot, stall };
    })
    .sort((a, b) => a.row - b.row || a.col - b.col);
}
