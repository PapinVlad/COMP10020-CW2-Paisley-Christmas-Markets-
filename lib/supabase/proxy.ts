import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

/**
 * Refreshes the Supabase session on every matched request (called from proxy.ts).
 *
 * Server Components cannot write cookies, so an expired access token would
 * never be renewed there. The proxy runs before rendering and can: it
 * refreshes the token, passes it on to Server Components (request cookies)
 * and back to the browser (response cookies).
 *
 * This is not access control. Pages and server actions still check the user
 * themselves, and RLS protects the data.
 */
export async function updateSession(request: NextRequest) {
  const { url, publishableKey } = getSupabasePublicEnv();
  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        // No-cache headers stop a CDN from caching one user's auth cookies.
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Do not put code between createServerClient and getClaims():
  // getClaims() is what triggers the refresh and the setAll() call above.
  await supabase.auth.getClaims();

  // Return exactly the response that setAll() last built. Any other response
  // would drop the refreshed cookies and sign the user out on the next request.
  return response;
}
