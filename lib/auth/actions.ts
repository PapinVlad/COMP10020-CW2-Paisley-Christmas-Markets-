"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { DEMO_PASSWORD_MESSAGE, isDemoAccount } from "@/lib/auth/demo";
import { authErrorMessage } from "@/lib/auth/errors";
import { homeForRole, safeNextPath, type Role } from "@/lib/auth/redirect";
import {
  fieldErrorsOf,
  newPasswordSchema,
  resetRequestSchema,
  signInSchema,
  signUpSchema,
  type FieldErrors,
} from "@/lib/auth/schemas";
import { getCurrentUser } from "@/lib/auth/session";
import { getDefaultMarketSlug } from "@/lib/markets/slug";
import { createClient } from "@/lib/supabase/server";

/*
 * Server Actions for the sign-in, sign-up and password forms. Each runs on the
 * server when its <form> is submitted (also without JavaScript), validates the
 * input again with the same zod schema as the browser, then calls Supabase Auth
 * with the server client, which writes the session cookies.
 */

export type AuthFormState = {
  fieldErrors?: FieldErrors;
  /** A problem with the whole form, shown in an alert above it. */
  formError?: string;
  /** A success message that keeps the person on the page (e.g. "check your email"). */
  notice?: string;
  /** What was entered, so a failed submit does not empty the form (never the password). */
  email?: string;
  ticked?: { privacy: boolean; marketing: boolean };
};

/** Logs errors the person cannot fix themselves, so they can be diagnosed on the server. */
function logAuthError(where: string, error: { code?: string; status?: number; message?: string } | null) {
  if (error && error.code !== "invalid_credentials") console.error(`[auth] ${where}:`, error.code ?? error.status, error.message);
}

const text = (form: FormData, key: string) => {
  const v = form.get(key);
  return typeof v === "string" ? v : "";
};

async function roleOf(userId: string): Promise<Role> {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  return data?.role === "admin" ? "admin" : "trader";
}

/** This site's origin, for links in e-mails (the request's own Origin header). */
async function siteOrigin(): Promise<string> {
  const h = await headers();
  const origin = h.get("origin");
  if (origin) return origin;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

export async function signIn(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = text(form, "email");
  const parsed = signInSchema.safeParse({ email, password: text(form, "password") });
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), email };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    logAuthError("sign in", error);
    return { formError: authErrorMessage(error), email };
  }

  redirect(safeNextPath(text(form, "next")) ?? homeForRole(await roleOf(data.user.id)));
}

export async function signUp(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = text(form, "email");
  const ticked = { privacy: form.get("privacy") === "on", marketing: form.get("marketing") === "on" };
  const parsed = signUpSchema.safeParse({
    email,
    password: text(form, "password"),
    privacy: form.get("privacy"),
    marketing: form.get("marketing"),
  });
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), email, ticked };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      // Read once by the sign-up trigger, which records the consents with a timestamp.
      data: { consents: { privacy_policy: parsed.data.privacy, marketing: parsed.data.marketing } },
      emailRedirectTo: `${await siteOrigin()}/auth/callback?next=${encodeURIComponent(safeNextPath(text(form, "next")) ?? "/trader")}`,
    },
  });
  if (error) {
    logAuthError("sign up", error);
    return { formError: authErrorMessage(error), email, ticked };
  }

  // With e-mail confirmation on, there is no session until the link is opened.
  if (!data.session) {
    return { notice: `We have sent a confirmation link to ${parsed.data.email}. Open it to finish creating your account.` };
  }
  redirect(safeNextPath(text(form, "next")) ?? "/trader");
}

export async function requestPasswordReset(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = text(form, "email");
  const parsed = resetRequestSchema.safeParse({ email });
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), email };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await siteOrigin()}/auth/callback?next=/login/new-password`,
  });
  if (error?.status === 429) return { formError: authErrorMessage(error), email };
  logAuthError("password reset", error);

  // The same answer whether or not the account exists, so the form cannot be
  // used to find out who has an account.
  return {
    notice: `If there is an account for ${parsed.data.email}, we have sent it a link to choose a new password. The link works once and expires after an hour.`,
  };
}

export async function updatePassword(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const parsed = newPasswordSchema.safeParse({ password: text(form, "password"), confirm: text(form, "confirm") });
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error) };

  // A signed-in demo user can open this page directly; the shared password must stay.
  const user = await getCurrentUser();
  if (isDemoAccount(user?.email)) return { formError: DEMO_PASSWORD_MESSAGE };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error || !data.user) {
    logAuthError("new password", error);
    return { formError: authErrorMessage(error) };
  }

  redirect(homeForRole(await roleOf(data.user.id)));
}

/** Signs out and stays on the current page, unless that page needs an account. */
export async function signOut(form: FormData) {
  const supabase = await createClient();
  await supabase.auth.signOut();
  const from = safeNextPath(text(form, "from"));
  const needsAccount = from && /^\/(trader|admin|account)(\/|$|\?)/.test(from);
  // Not "/": its redirect to the default market lives in next.config, which a
  // Server Action redirect does not pass through.
  redirect(from && !needsAccount ? from : `/${getDefaultMarketSlug()}`);
}
