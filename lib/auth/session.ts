import "server-only";

import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { loginPath, type Role } from "@/lib/auth/redirect";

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

/**
 * The guard for every admin page and admin action (layouts alone are not a
 * security boundary). Signed out → sign in and come back; signed in without
 * the admin role → 404, so the area is not even confirmed to exist.
 * RLS enforces the same rule in the database.
 */
export async function requireAdmin(returnTo = "/admin"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(loginPath(returnTo));
  if (user.role !== "admin") notFound();
  return user;
}
