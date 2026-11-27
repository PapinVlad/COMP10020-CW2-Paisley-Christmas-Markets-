import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

/**
 * Supabase client for Client Components (runs in the browser).
 * createBrowserClient is a singleton, so calling this repeatedly is cheap.
 * The session lives in cookies, so the server sees the same signed-in user.
 */
export function createClient() {
  const { url, publishableKey } = getSupabasePublicEnv();
  return createBrowserClient(url, publishableKey);
}
