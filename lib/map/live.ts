import { plotRowSchema, stallRowSchema } from "@/lib/data/schemas";
import { toPlot, toStall, type PlotWithStall } from "@/lib/data/types";

/*
 * Merging live database changes (Supabase Realtime) into the plots a map
 * shows. Pure functions, so the rules are unit-tested; every incoming row is
 * validated with the same zod schemas as the data layer, and a row that does
 * not belong to this map is ignored.
 *
 * Each returns the new plots and a sentence to announce, or null when nothing
 * a visitor can see has changed.
 */

export type LiveResult = { plots: PlotWithStall[]; announcement: string | null };

/** A plot row was inserted or updated (its status changed). */
export function applyPlotRow(plots: PlotWithStall[], marketId: string, row: unknown): LiveResult {
  const parsed = plotRowSchema.safeParse(row);
  if (!parsed.success || parsed.data.market_id !== marketId) return { plots, announcement: null };
  const plot = toPlot(parsed.data);
  const existing = plots.find((p) => p.id === plot.id);
  if (!existing) {
    return { plots: [...plots, { ...plot, stall: null }].sort((a, b) => a.row - b.row || a.col - b.col), announcement: null };
  }
  if (existing.status === plot.status) return { plots, announcement: null };
  const next = plots.map((p) => (p.id === plot.id ? { ...p, ...plot, stall: plot.status === "occupied" ? p.stall : null } : p));
  const announcement = plot.status === "free" ? `Plot ${plot.code} is free again.` : null;
  return { plots: next, announcement };
}

/** A stall row was inserted or updated: it stands on its plot. */
export function applyStallRow(plots: PlotWithStall[], marketId: string, row: unknown): LiveResult {
  const parsed = stallRowSchema.safeParse(row);
  if (!parsed.success || parsed.data.market_id !== marketId) return { plots, announcement: null };
  const stall = toStall(parsed.data);
  const target = plots.find((p) => p.id === stall.plotId);
  if (!target) return { plots, announcement: null };
  const isNew = target.stall?.id !== stall.id;
  const next = plots.map((p) => (p.id === stall.plotId ? { ...p, status: "occupied" as const, stall } : p));
  return { plots: next, announcement: isNew ? `New on the map: ${stall.name}, plot ${target.code}.` : null };
}

/** A stall was deleted (only its id is sent): its plot shows as free. */
export function removeStall(plots: PlotWithStall[], oldRow: unknown): LiveResult {
  const id = (oldRow as { id?: unknown } | null)?.id;
  // without a string id, "p.stall?.id === id" would match every plot that has no stall
  if (typeof id !== "string") return { plots, announcement: null };
  const target = plots.find((p) => p.stall?.id === id);
  if (!target) return { plots, announcement: null };
  const next = plots.map((p) => (p.id === target.id ? { ...p, status: "free" as const, stall: null } : p));
  return { plots: next, announcement: `Plot ${target.code} is free again.` };
}
