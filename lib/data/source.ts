import { z } from "zod";

/** The tables the public site reads. */
export const collections = ["markets", "plots", "stalls", "faqs", "events"] as const;
export type Collection = (typeof collections)[number];

/**
 * A data source returns raw rows (unknown shape). lib/data/index.ts validates
 * every row with the zod schemas, so a source can never smuggle bad data in.
 */
export interface DataSource {
  readonly name: "mock" | "supabase";
  /** All rows of a collection, optionally only those of one market. */
  rows(collection: Collection, marketId?: string): Promise<unknown[]>;
  /**
   * A market's plots and their stalls, read together in ONE snapshot. Two
   * separate reads could straddle an approval (plot read free, stall read
   * present) and make the strict join fail the whole page.
   */
  plotsWithStalls(marketId: string): Promise<{ plots: unknown[]; stalls: unknown[] }>;
}

const dataSourceSchema = z.enum(["mock", "supabase"]).default("mock");

/** DATA_SOURCE=mock (default until Iteration 2) or supabase. */
export function parseDataSourceName(value: string | undefined) {
  const result = dataSourceSchema.safeParse(value || undefined);
  if (!result.success) {
    throw new Error(`DATA_SOURCE must be "mock" or "supabase", got "${value}"`);
  }
  return result.data;
}
