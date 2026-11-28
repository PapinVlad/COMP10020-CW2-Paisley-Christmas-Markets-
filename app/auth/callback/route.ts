import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { safeNextPath } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";

/**
 * Where links in Supabase Auth e-mails land (password reset, sign-up confirmation).
 *
 * - Default templates (PKCE flow): Supabase checks the link, then redirects here
 *   with ?code=…, which is exchanged for a session (cookies are set here).
 * - Custom templates may send ?token_hash=…&type=… instead (verifyOtp).
 * Then the visitor goes on to ?next= (only a path on this site), or back to
 * sign-in with an explanation if the link has expired or was already used.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNextPath(url.searchParams.get("next")) ?? "/trader";
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  const supabase = await createClient();
  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  }

  const target = new URL(ok ? next : "/login?error=link", url.origin);
  return NextResponse.redirect(target, { status: 303 });
}
