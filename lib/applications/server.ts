import "server-only";

import { connection } from "next/server";
import type { ApplicationStatus } from "@/lib/applications/schema";
import type { StallCategory } from "@/lib/theme/categories";
import { createClient } from "@/lib/supabase/server";

/*
 * Reads for the application flow. They always go to Supabase with the
 * visitor's own session (RLS applies), whatever DATA_SOURCE says: an
 * application is written there, and a plot's status must be the live one,
 * not a cached copy.
 */

export type ApplyTarget = {
  market: { id: string; slug: string; name: string; starts_on: string; ends_on: string };
  plot: { id: string; code: string; status: "free" | "occupied" | "unavailable" };
};

/** The market and plot behind /[market]/apply/[plotCode], or null if either does not exist. */
export async function getApplyTarget(marketSlug: string, plotCode: string): Promise<ApplyTarget | null> {
  await connection();
  const supabase = await createClient();
  const { data: market } = await supabase.from("markets").select("id, slug, name, starts_on, ends_on").eq("slug", marketSlug).maybeSingle();
  if (!market) return null;
  const { data: plot } = await supabase
    .from("plots")
    .select("id, code, status")
    .eq("market_id", market.id)
    .eq("code", plotCode)
    .maybeSingle();
  if (!plot) return null;
  return { market, plot } as ApplyTarget;
}

/** Codes of the free plots of a market, for "try one of these instead". */
export async function getFreePlotCodes(marketId: string, limit = 6): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("plots").select("code").eq("market_id", marketId).eq("status", "free").order("code").limit(limit);
  return (data ?? []).map((p) => p.code as string);
}

/** The signed-in trader's pending application for this plot, if any (RLS: only their own). */
export async function getMyPendingApplication(plotId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("applications")
    .select("id, business_name, created_at")
    .eq("plot_id", plotId)
    .eq("status", "pending")
    .maybeSingle();
  return data as { id: string; business_name: string; created_at: string } | null;
}

export type MyApplication = {
  id: string;
  status: ApplicationStatus;
  businessName: string;
  category: StallCategory;
  createdAt: string;
  decidedAt: string | null;
  adminNote: string | null;
  market: { slug: string; name: string };
  plotCode: string;
};

/** Every application of the signed-in user, newest first. RLS returns only their own. */
export async function getMyApplications(): Promise<MyApplication[]> {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("applications")
    .select("id, status, business_name, category, created_at, decided_at, admin_note, markets(slug, name), plots(code)")
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Could not read your applications: ${error.message}`);
  type Row = {
    id: string;
    status: ApplicationStatus;
    business_name: string;
    category: StallCategory;
    created_at: string;
    decided_at: string | null;
    admin_note: string | null;
    markets: { slug: string; name: string } | null;
    plots: { code: string } | null;
  };
  return ((data ?? []) as unknown as Row[]).map((r) => ({
    id: r.id,
    status: r.status,
    businessName: r.business_name,
    category: r.category,
    createdAt: r.created_at,
    decidedAt: r.decided_at,
    adminNote: r.admin_note,
    market: r.markets ?? { slug: "", name: "Unknown market" },
    plotCode: r.plots?.code ?? "?",
  }));
}
