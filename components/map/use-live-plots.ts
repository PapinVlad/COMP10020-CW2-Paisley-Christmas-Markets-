"use client";

import { useEffect, useState } from "react";
import type { PlotWithStall } from "@/lib/data/types";
import { applyPlotRow, applyStallRow, removeStall, type LiveResult } from "@/lib/map/live";
import { createClient } from "@/lib/supabase/client";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The plots of one market, kept up to date while the page is open: when an
 * organiser approves an application (or a stall is removed), every visitor's
 * map changes without a reload, and a polite live region says what changed.
 *
 * Only subscribes for real database ids (with the mock data source, nothing
 * changes, so there is nothing to listen to).
 */
export function useLivePlots(initial: PlotWithStall[], marketId: string) {
  const [state, setState] = useState({ base: initial, plots: initial, announcement: null as string | null });
  // true once the Realtime channel is subscribed (shown as data-live="on" on the map, for tests and debugging)
  const [live, setLive] = useState(false);

  // New server data (a navigation or refresh) replaces the live copy.
  if (state.base !== initial) setState({ base: initial, plots: initial, announcement: null });

  useEffect(() => {
    if (!UUID.test(marketId)) return;
    let supabase: ReturnType<typeof createClient>;
    try {
      supabase = createClient();
    } catch {
      return; // Supabase is not configured (e.g. a mock-only environment)
    }
    const update = (change: (plots: PlotWithStall[]) => LiveResult) =>
      setState((s) => {
        const result = change(s.plots);
        return result.plots === s.plots ? s : { ...s, plots: result.plots, announcement: result.announcement ?? s.announcement };
      });

    const channel = supabase
      .channel(`map:${marketId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "plots", filter: `market_id=eq.${marketId}` }, (p) => {
        if (p.eventType !== "DELETE") update((plots) => applyPlotRow(plots, marketId, p.new));
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "stalls", filter: `market_id=eq.${marketId}` }, (p) =>
        update((plots) => applyStallRow(plots, marketId, p.new)),
      )
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "stalls", filter: `market_id=eq.${marketId}` }, (p) =>
        update((plots) => applyStallRow(plots, marketId, p.new)),
      )
      // Deletes carry only the id, so they cannot be filtered by market: removeStall ignores ids not on this map.
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "stalls" }, (p) => update((plots) => removeStall(plots, p.old)))
      .subscribe((status) => setLive(status === "SUBSCRIBED"));

    return () => {
      setLive(false);
      void supabase.removeChannel(channel);
    };
  }, [marketId]);

  return { plots: state.plots, announcement: state.announcement, live };
}
