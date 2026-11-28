"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { FieldErrors } from "@/lib/auth/schemas";
import demoAccounts from "@/lib/auth/demo-accounts.json";
import { loginPath } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type DeleteState = { fieldErrors?: FieldErrors; formError?: string };

const DEMO_EMAILS = new Set(demoAccounts.map((a) => a.email));

/** Marketing e-mails yes/no. A change of mind is a new consent row, with its time (the table is append-only). */
export async function setMarketingConsent(form: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect(loginPath("/account"));
  const granted = form.get("marketing") === "yes";
  const supabase = await createClient();
  // the same answer again is not a new consent: record only changes
  const { data: latest } = await supabase
    .from("consents")
    .select("granted")
    .eq("user_id", user.id)
    .eq("purpose", "marketing")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if ((latest?.granted ?? false) === granted) redirect("/account?consent=same#emails");
  const { error } = await supabase.from("consents").insert({ user_id: user.id, purpose: "marketing", granted });
  if (error) {
    console.error("[account] consent:", error.code, error.message);
    redirect("/account?consent=error#emails");
  }
  redirect(`/account?consent=${granted ? "yes" : "no"}#emails`);
}

/**
 * Deletes the signed-in person's account and, by cascade, their profile,
 * applications, consents and stall (whose plot becomes free again).
 *
 * 1. They confirm by typing their own e-mail address.
 * 2. Every session is signed out first (revoking refresh tokens), because
 *    deleting a user does not end tokens that were already issued.
 * 3. The user is deleted with the secret key: the only use of it in the app.
 */
export async function deleteAccount(_prev: DeleteState, form: FormData): Promise<DeleteState> {
  const user = await getCurrentUser();
  if (!user) redirect(loginPath("/account"));

  const typed = String(form.get("confirm_email") ?? "").trim().toLowerCase();
  if (!typed) return { fieldErrors: { confirm_email: "Type your email address to confirm" } };
  if (typed !== (user.email ?? "").toLowerCase()) {
    return { fieldErrors: { confirm_email: "That is not the email address of this account" } };
  }
  if (DEMO_EMAILS.has(typed)) {
    return { formError: "The demo accounts cannot be deleted, so that everyone can keep trying the site. Create your own account to try deleting it." };
  }

  // Markets whose map will lose a stall: their cached pages must be refreshed.
  const supabase = await createClient();
  const { data: stalls } = await supabase.from("stalls").select("markets(slug)").eq("trader_id", user.id);
  const slugs = (stalls ?? []).map((s) => (s.markets as unknown as { slug: string } | null)?.slug).filter((s): s is string => !!s);

  await supabase.auth.signOut({ scope: "global" });
  const { error } = await createAdminClient().auth.admin.deleteUser(user.id);
  if (error) {
    console.error("[account] delete:", error.status, error.message);
    return { formError: "Something went wrong on our side and your account was not deleted. You have been signed out; sign in and try again." };
  }

  if (slugs.length > 0) {
    updateTag("markets");
    for (const slug of new Set(slugs)) updateTag(`market:${slug}`);
  }
  redirect("/account/deleted");
}
