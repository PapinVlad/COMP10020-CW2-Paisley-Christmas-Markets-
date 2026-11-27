import "server-only";

import { cacheTag } from "next/cache";
import { z } from "zod";
import { createMockSource } from "@/lib/data/mock-source";
import { eventRowSchema, faqRowSchema, marketRowSchema, plotRowSchema, stallRowSchema } from "@/lib/data/schemas";
import { parseDataSourceName, type DataSource } from "@/lib/data/source";
import { createSupabaseSource } from "@/lib/data/supabase-source";
import {
  joinPlotsWithStalls,
  toEvent,
  toFaq,
  toMarket,
  toPlot,
  toStall,
  type Faq,
  type Market,
  type MarketEvent,
  type PlotWithStall,
} from "@/lib/data/types";

/*
 * The data access layer. Pages call these functions and never know whether the
 * data comes from the mock API or Supabase (DATA_SOURCE). Results are cached
 * with "use cache", so market pages can be prerendered as static HTML; each is
 * tagged so an admin edit can revalidate exactly one market (Iteration 4).
 */

function source(): DataSource {
  return parseDataSourceName(process.env.DATA_SOURCE) === "supabase"
    ? createSupabaseSource()
    : createMockSource();
}

async function parsed<T extends z.ZodType>(schema: T, collection: Parameters<DataSource["rows"]>[0], marketId?: string) {
  const rows = await source().rows(collection, marketId);
  return z.array(schema).parse(rows) as z.infer<T>[];
}

export async function listMarkets(): Promise<Market[]> {
  "use cache";
  cacheTag("markets");
  return (await parsed(marketRowSchema, "markets")).map(toMarket);
}

export async function getMarketBySlug(slug: string): Promise<Market | null> {
  "use cache";
  cacheTag("markets", `market:${slug}`);
  const markets = (await parsed(marketRowSchema, "markets")).map(toMarket);
  return markets.find((m) => m.slug === slug) ?? null;
}

/** Plots in reading order (row by row), each with its stall if occupied. */
export async function getMarketPlots(market: Pick<Market, "id" | "slug">): Promise<PlotWithStall[]> {
  "use cache";
  cacheTag(`market:${market.slug}`);
  const [plots, stalls] = await Promise.all([
    parsed(plotRowSchema, "plots", market.id),
    parsed(stallRowSchema, "stalls", market.id),
  ]);
  return joinPlotsWithStalls(plots.map(toPlot), stalls.map(toStall));
}

/** FAQs sorted by audience (visitors first), then by sort order. */
export async function getMarketFaqs(market: Pick<Market, "id" | "slug">): Promise<Faq[]> {
  "use cache";
  cacheTag(`market:${market.slug}`);
  const faqs = (await parsed(faqRowSchema, "faqs", market.id)).map(toFaq);
  return faqs.sort(
    (a, b) => (a.audience === b.audience ? 0 : a.audience === "visitor" ? -1 : 1) || a.sortOrder - b.sortOrder,
  );
}

/** Events in time order. */
export async function getMarketEvents(market: Pick<Market, "id" | "slug">): Promise<MarketEvent[]> {
  "use cache";
  cacheTag(`market:${market.slug}`);
  const events = (await parsed(eventRowSchema, "events", market.id)).map(toEvent);
  return events.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}
