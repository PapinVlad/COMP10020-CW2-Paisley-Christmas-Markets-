import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

/**
 * Supabase client for Server Components, Server Actions and Route Handlers.
 * Create a new one per request (never share it between requests): it reads
 * the signed-in user's session from that request's cookies.
 *
 * It uses the publishable key, so every query runs as the signed-in user and
 * Row Level Security applies. To check who is signed in, use
 * `supabase.auth.getClaims()`, never `getSession()`: session cookies can be forged.
 */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, publishableKey } = getSupabasePublicEnv();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Server Components cannot set cookies. That is fine here because
          // proxy.ts refreshes the session and writes the cookies on every request.
        }
      },
    },
  });
}
