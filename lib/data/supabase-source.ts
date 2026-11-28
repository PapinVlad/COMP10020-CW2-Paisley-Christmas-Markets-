import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Collection, DataSource } from "@/lib/data/source";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

/**
 * Reads public market content from Supabase as a signed-out visitor (anon).
 *
 * The public pages are prerendered and cached ("use cache"), so they must not
 * depend on the visitor's cookies: this client has no session and sees exactly
 * what RLS lets anyone see. Signed-in pages use lib/supabase/server.ts instead.
 */
let client: SupabaseClient | undefined;

function anonClient(): SupabaseClient {
  if (!client) {
    const { url, publishableKey } = getSupabasePublicEnv();
    client = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }
  return client;
}

export function createSupabaseSource(supabase: () => SupabaseClient = anonClient): DataSource {
  return {
    name: "supabase",
    async rows(collection: Collection, marketId?: string) {
      let query = supabase().from(collection).select("*");
      if (marketId) query = query.eq("market_id", marketId);
      const { data, error } = await query;
      if (error) throw new Error(`Supabase: could not read ${collection}: ${error.message}`);
      return data ?? [];
    },
  };
}
