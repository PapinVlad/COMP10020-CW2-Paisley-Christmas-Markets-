"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { datesHoursSchema, faqFormSchema, marketTextsSchema, themeFormSchema } from "@/lib/admin/schemas";
import { fieldErrorsOf, type FieldErrors } from "@/lib/auth/schemas";
import { requireAdmin } from "@/lib/auth/session";
import { isValidMarketSlug } from "@/lib/markets/slug";
import { createClient } from "@/lib/supabase/server";

/*
 * Server Actions of the admin area. Every one starts with requireAdmin()
 * (the page's guard is not enough: an action can be called directly), then
 * writes as the organiser so RLS applies, then expires the cached public
 * pages of that market (updateTag), so visitors see the change at once.
 */

export type AdminFormState = {
  fieldErrors?: FieldErrors;
  formError?: string;
  notice?: string;
  values?: Record<string, string>;
};

const SAVED = "Saved. The public pages show the change now.";
const FAILED = "Something went wrong on our side, so nothing was saved. Try again in a moment.";

/** Expire every cached page of one market (and the market list, for names and the default redirect). */
function refreshMarket(slug: string) {
  updateTag("markets");
  updateTag(`market:${slug}`);
}

const rawValues = (form: FormData) =>
  Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;

// ---------------------------------------------------------------- decisions

const idSchema = z.uuid();
const noteSchema = z.string().trim().max(500, "Keep the note to 500 characters");

async function marketSlugOf(applicationId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("applications").select("markets(slug)").eq("id", applicationId).maybeSingle();
  return (data as unknown as { markets: { slug: string } } | null)?.markets.slug ?? null;
}

function decisionError(error: { code?: string; message: string }) {
  if (/no longer free/.test(error.message)) return "The plot is no longer free, so this application cannot be approved.";
  if (/Only a pending application/.test(error.message)) return "This application has already been decided or withdrawn.";
  console.error("[admin] decision:", error.code, error.message);
  return FAILED;
}

export async function approveApplication(applicationId: string, _prev: AdminFormState, form: FormData): Promise<AdminFormState> {
  await requireAdmin(`/admin/applications/${applicationId}`);
  const id = idSchema.safeParse(applicationId);
  const note = noteSchema.safeParse(form.get("note") ?? "");
  if (!id.success) return { formError: "Unknown application." };
  if (!note.success) return { fieldErrors: { note: note.error.issues[0].message }, values: rawValues(form) };

  const supabase = await createClient();
  // how many other pending applications for the same plot the approval will reject (for the confirmation)
  const { data: self } = await supabase.from("applications").select("plot_id").eq("id", id.data).maybeSingle();
  const { count: rivals } = self
    ? await supabase.from("applications").select("id", { count: "exact", head: true }).eq("plot_id", self.plot_id).eq("status", "pending").neq("id", id.data)
    : { count: 0 };
  const { error } = await supabase.rpc("approve_application", { application_id: id.data, note: note.data || null });
  if (error) return { formError: decisionError(error), values: rawValues(form) };

  const slug = await marketSlugOf(id.data);
  if (slug) refreshMarket(slug);
  redirect(`/admin/applications/${id.data}?decided=approved&rejected=${rivals ?? 0}`);
}

export async function rejectApplication(applicationId: string, _prev: AdminFormState, form: FormData): Promise<AdminFormState> {
  await requireAdmin(`/admin/applications/${applicationId}`);
  const id = idSchema.safeParse(applicationId);
  const note = noteSchema.min(1, "Say why, so the trader knows").safeParse(form.get("note") ?? "");
  if (!id.success) return { formError: "Unknown application." };
  if (!note.success) return { fieldErrors: { note: note.error.issues[0].message }, values: rawValues(form) };

  const supabase = await createClient();
  const { error } = await supabase.rpc("reject_application", { application_id: id.data, note: note.data });
  if (error) return { formError: decisionError(error), values: rawValues(form) };
  redirect(`/admin/applications/${id.data}?decided=rejected`);
}

// ---------------------------------------------------------------- market content

async function updateMarket(slug: string, changes: Record<string, unknown>): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("markets").update(changes).eq("slug", slug).select("id");
  if (error || data.length !== 1) {
    if (error) console.error("[admin] update market:", error.code, error.message);
    return FAILED;
  }
  refreshMarket(slug);
  return null;
}

function checkSlug(slug: string) {
  if (!isValidMarketSlug(slug)) throw new Error("Unknown market");
}

export async function saveMarketTexts(slug: string, _prev: AdminFormState, form: FormData): Promise<AdminFormState> {
  await requireAdmin(`/admin/content?market=${slug}`);
  checkSlug(slug);
  const parsed = marketTextsSchema.safeParse(rawValues(form));
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values: rawValues(form) };
  const failed = await updateMarket(slug, parsed.data);
  return failed ? { formError: failed, values: rawValues(form) } : { notice: SAVED };
}

export async function saveDatesHours(slug: string, _prev: AdminFormState, form: FormData): Promise<AdminFormState> {
  await requireAdmin(`/admin/content/hours?market=${slug}`);
  checkSlug(slug);
  const parsed = datesHoursSchema.safeParse(rawValues(form));
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values: rawValues(form) };
  const failed = await updateMarket(slug, parsed.data);
  return failed ? { formError: failed, values: rawValues(form) } : { notice: SAVED };
}

export async function saveTheme(slug: string, _prev: AdminFormState, form: FormData): Promise<AdminFormState> {
  await requireAdmin(`/admin/content/theme?market=${slug}`);
  checkSlug(slug);
  const parsed = themeFormSchema.safeParse(rawValues(form));
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values: rawValues(form) };

  const supabase = await createClient();
  const { data: market } = await supabase.from("markets").select("theme").eq("slug", slug).maybeSingle();
  if (!market) return { formError: FAILED };
  const failed = await updateMarket(slug, { theme: { ...(market.theme as object), palette: parsed.data } });
  return failed ? { formError: failed, values: rawValues(form) } : { notice: SAVED };
}

// ---------------------------------------------------------------- FAQ

/** Adds an FAQ (faqId null) or edits one. */
export async function saveFaq(slug: string, faqId: string | null, _prev: AdminFormState, form: FormData): Promise<AdminFormState> {
  await requireAdmin(`/admin/content/faq?market=${slug}`);
  checkSlug(slug);
  const parsed = faqFormSchema.safeParse(rawValues(form));
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values: rawValues(form) };

  const supabase = await createClient();
  const { data: market } = await supabase.from("markets").select("id").eq("slug", slug).maybeSingle();
  if (!market) return { formError: FAILED };
  const result = faqId
    ? await supabase.from("faqs").update(parsed.data).eq("id", faqId).eq("market_id", market.id).select("id")
    : await supabase.from("faqs").insert({ ...parsed.data, market_id: market.id }).select("id");
  if (result.error || result.data.length !== 1) {
    if (result.error) console.error("[admin] faq:", result.error.code, result.error.message);
    return { formError: FAILED, values: rawValues(form) };
  }
  refreshMarket(slug);
  return { notice: faqId ? SAVED : "Question added. The public pages show it now." };
}

export async function deleteFaq(slug: string, form: FormData) {
  await requireAdmin(`/admin/content/faq?market=${slug}`);
  checkSlug(slug);
  const id = idSchema.safeParse(form.get("id"));
  if (id.success) {
    const supabase = await createClient();
    const { data } = await supabase.from("faqs").delete().eq("id", id.data).select("id");
    if (data?.length) refreshMarket(slug);
  }
  redirect(`/admin/content/faq?market=${slug}&deleted=1`);
}
