import "server-only";

import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/auth/redirect";

export type CurrentUser = { id: string; email: string | null; role: Role };

/**
 * Who is signed in, from this request's cookies, or null.
 *
 * getClaims() verifies the access token's signature (never trust getSession()
 * on the server: its cookie can be forged). The role comes from the profiles
 * table through RLS, so it is always current.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  // Only ever at request time: never while prerendering or prefetching a page
  // (checking the token reads the clock, which a prerender must not do).
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  const id = data.claims.sub;
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", id).maybeSingle();
  return {
    id,
    email: typeof data.claims.email === "string" ? data.claims.email : null,
    role: profile?.role === "admin" ? "admin" : "trader",
  };
}
