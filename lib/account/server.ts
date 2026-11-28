import "server-only";

import { connection } from "next/server";
import type { CurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

/*
 * "My data": everything the platform stores about the signed-in person, read
 * with their own session (RLS returns only their rows). The same object is
 * shown on /account and downloaded as JSON by /account/export, so the page
 * and the export can never disagree.
 */

export type MyData = {
  exportedAt: string;
  account: { id: string; email: string | null; role: string; displayName: string | null; createdAt: string | null };
  consents: { purpose: string; granted: boolean; createdAt: string }[];
  applications: {
    id: string;
    market: string;
    plot: string;
    status: string;
    businessName: string;
    contactName: string;
    email: string;
    phone: string;
    category: string;
    products: string[];
    description: string;
    organiserNote: string | null;
    sentAt: string;
    decidedAt: string | null;
  }[];
  stalls: { market: string; plot: string; name: string; category: string; description: string; products: string[] }[];
};

export async function getMyData(user: CurrentUser): Promise<MyData> {
  await connection();
  const supabase = await createClient();
  const [profile, consents, applications, stalls] = await Promise.all([
    supabase.from("profiles").select("display_name, role, created_at").eq("id", user.id).maybeSingle(),
    supabase.from("consents").select("purpose, granted, created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase
      .from("applications")
      .select("id, status, business_name, contact_name, email, phone, category, products, description, admin_note, created_at, decided_at, markets(name), plots(code)")
      .eq("applicant_id", user.id)
      .order("created_at", { ascending: false }),
    supabase.from("stalls").select("name, category, description, products, markets(name), plots(code)").eq("trader_id", user.id),
  ]);
  for (const r of [profile, consents, applications, stalls]) {
    if (r.error) throw new Error(`Could not read your data: ${r.error.message}`);
  }

  type Named = { name: string } | null;
  type Coded = { code: string } | null;
  return {
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      email: user.email,
      role: profile.data?.role ?? user.role,
      displayName: profile.data?.display_name ?? null,
      createdAt: profile.data?.created_at ?? null,
    },
    consents: (consents.data ?? []).map((c) => ({ purpose: c.purpose, granted: c.granted, createdAt: c.created_at })),
    applications: (applications.data ?? []).map((a) => ({
      id: a.id,
      market: (a.markets as unknown as Named)?.name ?? "",
      plot: (a.plots as unknown as Coded)?.code ?? "",
      status: a.status,
      businessName: a.business_name,
      contactName: a.contact_name,
      email: a.email,
      phone: a.phone,
      category: a.category,
      products: a.products,
      description: a.description,
      organiserNote: a.admin_note,
      sentAt: a.created_at,
      decidedAt: a.decided_at,
    })),
    stalls: (stalls.data ?? []).map((s) => ({
      market: (s.markets as unknown as Named)?.name ?? "",
      plot: (s.plots as unknown as Coded)?.code ?? "",
      name: s.name,
      category: s.category,
      description: s.description,
      products: s.products,
    })),
  };
}

/** The newest marketing consent row decides: "granted" or not (no row = never asked = no). */
export function currentMarketing(consents: MyData["consents"]): boolean {
  return consents.find((c) => c.purpose === "marketing")?.granted ?? false;
}
