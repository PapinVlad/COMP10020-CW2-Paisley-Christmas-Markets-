import "server-only";

import { connection } from "next/server";
import type { ApplicationStatus } from "@/lib/applications/schema";
import { faqRowSchema, marketRowSchema, type FaqRow, type MarketRow } from "@/lib/data/schemas";
import type { StallCategory } from "@/lib/theme/categories";
import { createClient } from "@/lib/supabase/server";

/*
 * Reads for the admin area, always from Supabase with the organiser's own
 * session: RLS lets an admin see every application, and nothing here is
 * cached, so the organiser always works on the live data.
 * Callers must have passed requireAdmin() first.
 */

export type AdminMarket = { id: string; slug: string; name: string };

export async function listAdminMarkets(): Promise<AdminMarket[]> {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.from("markets").select("id, slug, name").order("name");
  if (error) throw new Error(`Could not read markets: ${error.message}`);
  return data;
}

export type MarketCounts = AdminMarket & { pending: number; freePlots: number; stalls: number };

/** Per market: applications waiting for a decision, free plots, stalls. */
export async function getOverview(): Promise<MarketCounts[]> {
  const markets = await listAdminMarkets();
  const supabase = await createClient();
  const count = async (table: "applications" | "plots" | "stalls", marketId: string, filter?: [string, string]) => {
    let q = supabase.from(table).select("id", { count: "exact", head: true }).eq("market_id", marketId);
    if (filter) q = q.eq(filter[0], filter[1]);
    const { count: n, error } = await q;
    if (error) throw new Error(`Could not count ${table}: ${error.message}`);
    return n ?? 0;
  };
  return Promise.all(
    markets.map(async (m) => {
      const [pending, freePlots, stalls] = await Promise.all([
        count("applications", m.id, ["status", "pending"]),
        count("plots", m.id, ["status", "free"]),
        count("stalls", m.id),
      ]);
      return { ...m, pending, freePlots, stalls };
    }),
  );
}

export type AdminApplication = {
  id: string;
  status: ApplicationStatus;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  category: StallCategory;
  products: string[];
  description: string;
  adminNote: string | null;
  createdAt: string;
  decidedAt: string | null;
  market: AdminMarket;
  plot: { id: string; code: string; status: string };
};

const APPLICATION_COLUMNS =
  "id, status, business_name, contact_name, email, phone, category, products, description, admin_note, created_at, decided_at, markets(id, slug, name), plots(id, code, status)";

type ApplicationRow = {
  id: string;
  status: ApplicationStatus;
  business_name: string;
  contact_name: string;
  email: string;
  phone: string;
  category: StallCategory;
  products: string[];
  description: string;
  admin_note: string | null;
  created_at: string;
  decided_at: string | null;
  markets: AdminMarket;
  plots: { id: string; code: string; status: string };
};

const toApplication = (r: ApplicationRow): AdminApplication => ({
  id: r.id,
  status: r.status,
  businessName: r.business_name,
  contactName: r.contact_name,
  email: r.email,
  phone: r.phone,
  category: r.category,
  products: r.products,
  description: r.description,
  adminNote: r.admin_note,
  createdAt: r.created_at,
  decidedAt: r.decided_at,
  market: r.markets,
  plot: r.plots,
});

/** The queue: newest first, optionally one status, one market and one plot. */
export async function listApplications(filter: { status: ApplicationStatus | "all"; marketId: string | null; plotCode?: string | null }) {
  await connection();
  const supabase = await createClient();
  let q = supabase.from("applications").select(APPLICATION_COLUMNS).order("created_at", { ascending: false }).limit(200);
  if (filter.status !== "all") q = q.eq("status", filter.status);
  if (filter.marketId) q = q.eq("market_id", filter.marketId);
  const { data, error } = await q;
  if (error) throw new Error(`Could not read applications: ${error.message}`);
  const all = (data as unknown as ApplicationRow[]).map(toApplication);
  return filter.plotCode ? all.filter((a) => a.plot.code === filter.plotCode) : all;
}

export type Rival = { id: string; businessName: string };

export async function getApplication(id: string): Promise<(AdminApplication & { rivals: Rival[] }) | null> {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.from("applications").select(APPLICATION_COLUMNS).eq("id", id).maybeSingle();
  if (error || !data) return null;
  const app = toApplication(data as unknown as ApplicationRow);
  const { data: rivals } = await supabase
    .from("applications")
    .select("id, business_name")
    .eq("plot_id", app.plot.id)
    .eq("status", "pending")
    .neq("id", id)
    .order("created_at");
  return { ...app, rivals: (rivals ?? []).map((r) => ({ id: r.id, businessName: r.business_name })) };
}

/** How many stalls of each category a market already has: the mix an organiser balances. */
export async function getStallMix(marketId: string): Promise<Record<StallCategory, number>> {
  const supabase = await createClient();
  const { data } = await supabase.from("stalls").select("category").eq("market_id", marketId);
  const mix = { food: 0, drinks: 0, crafts: 0, gifts: 0 } as Record<StallCategory, number>;
  for (const s of data ?? []) mix[s.category as StallCategory] += 1;
  return mix;
}

/** The oldest application still waiting at this market, other than this one: what to review next. */
export async function getNextPending(marketId: string, exceptId: string): Promise<{ id: string; businessName: string; plotCode: string } | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("applications")
    .select("id, business_name, plots(code)")
    .eq("market_id", marketId)
    .eq("status", "pending")
    .neq("id", exceptId)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  const row = data as unknown as { id: string; business_name: string; plots: { code: string } };
  return { id: row.id, businessName: row.business_name, plotCode: row.plots.code };
}

/** A market as stored, validated with the same schema the public site reads with. */
export async function getMarketForEdit(slug: string): Promise<MarketRow | null> {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.from("markets").select("*").eq("slug", slug).maybeSingle();
  return data ? marketRowSchema.parse(data) : null;
}

/** The market a content page edits: ?market=, else the default market, else the first. */
export async function resolveEditedMarket(slug: string | null) {
  const markets = await listAdminMarkets();
  const market =
    markets.find((m) => m.slug === slug) ?? markets.find((m) => m.slug === process.env.DEFAULT_MARKET_SLUG) ?? markets[0];
  return { markets, market };
}

export async function getMarketFaqs(marketId: string): Promise<FaqRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("faqs").select("*").eq("market_id", marketId).order("audience").order("sort_order");
  if (error) throw new Error(`Could not read FAQs: ${error.message}`);
  return data.map((r) => faqRowSchema.parse(r));
}
