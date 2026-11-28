import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

/*
 * Helpers for the RLS integration tests. They talk to the linked Supabase
 * project with the real API keys:
 *   - anon():          a signed-out visitor (publishable key, no session)
 *   - createTestUser(): a real auth user signed in with the publishable key,
 *                       so every query goes through RLS exactly as in the app
 *   - service():       the secret key, used ONLY to set up and clean up
 *
 * Test users get throwaway addresses (rls-…@example.com) and are deleted
 * afterwards; deleting a user cascades to their profile, applications and consents.
 */

const noSession = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };

export function anon(): SupabaseClient {
  const { url, publishableKey } = getSupabasePublicEnv();
  return createClient(url, publishableKey, noSession);
}

let serviceClient: SupabaseClient | undefined;
export function service(): SupabaseClient {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("SUPABASE_SECRET_KEY must be set in .env.local to run the RLS tests");
  serviceClient ??= createClient(getSupabasePublicEnv().url, secret, noSession);
  return serviceClient;
}

export type TestUser = { id: string; email: string; client: SupabaseClient };

const created: string[] = [];

export async function createTestUser(
  role: "trader" | "admin" = "trader",
  metadata: Record<string, unknown> = { consents: { privacy_policy: true, marketing: false } },
): Promise<TestUser> {
  const email = `rls-${role}-${randomUUID().slice(0, 8)}@example.com`;
  const password = `Rls-${randomUUID()}`;
  const { data, error } = await service().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: metadata,
  });
  if (error || !data.user) throw new Error(`could not create test user: ${error?.message}`);
  created.push(data.user.id);

  if (role === "admin") {
    const { error: promoteError } = await service().from("profiles").update({ role: "admin" }).eq("id", data.user.id);
    if (promoteError) throw new Error(`could not promote test admin: ${promoteError.message}`);
  }

  const client = anon();
  const { error: signInError } = await client.auth.signInWithPassword({ email, password });
  if (signInError) throw new Error(`test user could not sign in: ${signInError.message}`);
  return { id: data.user.id, email, client };
}

/** Deletes every user created by createTestUser (and, by cascade, their rows). */
export async function deleteTestUsers() {
  while (created.length > 0) {
    const id = created.pop()!;
    const { error } = await service().auth.admin.deleteUser(id);
    // 404: a test already deleted this user itself
    if (error && error.status !== 404) throw new Error(`could not delete test user ${id}: ${error.message}`);
  }
}

export type TestMarket = {
  marketId: string;
  slug: string;
  freePlots: { id: string; code: string }[];
  occupiedPlot: { id: string; code: string };
};

const createdMarkets: string[] = [];

/**
 * A throwaway market for tests that write: a copy of the Paisley demo row
 * under a random slug, with two free plots and one occupied plot with a stall.
 * The real demo markets are never written to, so the live site is never
 * affected. deleteTestMarkets() removes it (plots, stalls, faqs, events and
 * applications go with it by cascade).
 */
export async function createTestMarket(): Promise<TestMarket> {
  const { data: template, error } = await service().from("markets").select("*").eq("slug", "paisley").single();
  if (error || !template) throw new Error(`demo market paisley not found: ${error?.message}`);
  const slug = `rls-test-${randomUUID().slice(0, 8)}`;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id: _id, created_at: _createdAt, ...row } = template;
  const market = await service()
    .from("markets")
    .insert({ ...row, slug, name: "RLS Test Market (fictional)" })
    .select("id")
    .single();
  if (market.error) throw new Error(`could not create test market: ${market.error.message}`);
  const marketId = market.data.id as string;
  createdMarkets.push(marketId);

  const plots = await service()
    .from("plots")
    .insert([
      { market_id: marketId, code: "A1", col: 1, row: 1, status: "free" },
      { market_id: marketId, code: "A2", col: 2, row: 1, status: "free" },
      { market_id: marketId, code: "A3", col: 3, row: 1, status: "occupied" },
    ])
    .select("id, code, status");
  if (plots.error) throw new Error(`could not create test plots: ${plots.error.message}`);
  const occupiedPlot = plots.data.find((p) => p.status === "occupied")!;
  const stall = await service().from("stalls").insert({
    market_id: marketId,
    plot_id: occupiedPlot.id,
    slug: "rls-test-stall",
    name: "RLS Test Stall (fictional)",
    category: "gifts",
    products: ["Test baubles"],
  });
  if (stall.error) throw new Error(`could not create test stall: ${stall.error.message}`);

  return {
    marketId,
    slug,
    freePlots: plots.data.filter((p) => p.status === "free"),
    occupiedPlot,
  };
}

export async function deleteTestMarkets() {
  if (createdMarkets.length === 0) return;
  const { error } = await service().from("markets").delete().in("id", createdMarkets.splice(0));
  if (error) throw new Error(`could not delete test markets: ${error.message}`);
}

export function application(marketId: string, plotId: string, applicantId: string, overrides: Record<string, unknown> = {}) {
  return {
    market_id: marketId,
    plot_id: plotId,
    applicant_id: applicantId,
    business_name: "RLS Test Bakery (fictional)",
    contact_name: "Test Person",
    email: "rls-test@example.com",
    phone: "+44 141 496 0000",
    category: "food",
    products: ["Stollen", "Lebkuchen"],
    description: "Created by the RLS test suite and deleted afterwards.",
    ...overrides,
  };
}

/** Postgres error codes PostgREST passes through. */
export const PG = {
  insufficientPrivilege: "42501", // no grant, or an RLS check failed
  checkViolation: "23514",
  uniqueViolation: "23505",
  foreignKeyViolation: "23503",
} as const;
