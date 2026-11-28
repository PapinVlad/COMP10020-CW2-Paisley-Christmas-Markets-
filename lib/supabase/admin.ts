import "server-only";

import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

/**
 * Supabase client with the secret (service-role) key. It bypasses RLS, so it
 * is used in exactly one place: deleting an account (lib/account/actions.ts),
 * which Supabase only allows with this key. Everything else, including every
 * admin action, runs with the signed-in user's own rights.
 *
 * "server-only" makes the build fail if this module is ever imported into
 * browser code; the key has no NEXT_PUBLIC_ prefix, so Next.js never sends it.
 */
export function createAdminClient() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) throw new Error("SUPABASE_SECRET_KEY is not set (needed to delete accounts).");
  return createClient(getSupabasePublicEnv().url, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
