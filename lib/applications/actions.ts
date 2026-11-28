"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { AuthFormState } from "@/lib/auth/actions";
import { applicationSchema } from "@/lib/applications/schema";
import { getApplyTarget } from "@/lib/applications/server";
import { fieldErrorsOf, type FieldErrors } from "@/lib/auth/schemas";
import { getCurrentUser } from "@/lib/auth/session";
import { loginPath } from "@/lib/auth/redirect";
import { marketPaths } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

export type ApplicationFormState = Pick<AuthFormState, "formError" | "notice"> & {
  fieldErrors?: FieldErrors;
  /** What was entered, so a failed submit does not empty the form. */
  values?: Record<string, string>;
};

const FIELDS = ["business_name", "category", "products", "description", "contact_name", "email", "phone"] as const;

/**
 * Sends a plot application. Validates with the same schema as the browser,
 * records the consents given on the form (with a timestamp), then inserts a
 * pending application as the signed-in user. RLS and the CHECK constraints
 * are the last word: a taken plot or invalid data is refused by the database.
 */
export async function submitApplication(
  marketSlug: string,
  plotCode: string,
  _prev: ApplicationFormState,
  form: FormData,
): Promise<ApplicationFormState> {
  const values = Object.fromEntries(FIELDS.map((f) => [f, String(form.get(f) ?? "")]));
  values.privacy = form.get("privacy") === "on" ? "on" : "";
  values.marketing = form.get("marketing") === "on" ? "on" : "";

  const user = await getCurrentUser();
  const applyPath = marketPaths(marketSlug).apply(plotCode);
  if (!user) redirect(loginPath(applyPath));

  const parsed = applicationSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values };

  const target = await getApplyTarget(marketSlug, plotCode);
  if (!target) return { formError: "This plot no longer exists. Pick another one on the market map.", values };
  if (target.plot.status !== "free") {
    return { formError: `Plot ${plotCode} has just been taken. Pick another free plot on the market map.`, values };
  }

  const supabase = await createClient();
  const { privacy, marketing, ...application } = parsed.data;

  const consents = await supabase.from("consents").insert([
    { user_id: user.id, purpose: "privacy_policy", granted: privacy },
    { user_id: user.id, purpose: "marketing", granted: marketing },
  ]);
  if (consents.error) {
    console.error("[applications] consents:", consents.error.code, consents.error.message);
    return { formError: "Something went wrong on our side. Your application was not sent; try again in a moment.", values };
  }

  const { error } = await supabase.from("applications").insert({
    ...application,
    market_id: target.market.id,
    plot_id: target.plot.id,
    applicant_id: user.id,
  });
  if (error) {
    console.error("[applications] insert:", error.code, error.message);
    const formError =
      error.code === "23505"
        ? "You already have a pending application for this plot. You can follow it on My applications."
        : error.code === "42501"
          ? `Plot ${plotCode} is no longer open for applications. Pick another free plot on the market map.`
          : error.code === "23514"
            ? "Some details were not accepted. Check the form and try again."
            : "Something went wrong on our side. Your application was not sent; try again in a moment.";
    return { formError, values };
  }

  redirect(`${applyPath}?sent=1`);
}

const withdrawSchema = z.object({ id: z.uuid(), plot: z.string().max(3) });

/** Withdraws one of the signed-in trader's own pending applications (RLS enforces "own" and "pending"). */
export async function withdrawApplication(form: FormData) {
  const parsed = withdrawSchema.safeParse({ id: form.get("id"), plot: form.get("plot") });
  if (!parsed.success) redirect("/trader?withdrawn=error");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("applications")
    .update({ status: "withdrawn" })
    .eq("id", parsed.data.id)
    .eq("status", "pending")
    .select("id");
  if (error || !data?.length) {
    if (error) console.error("[applications] withdraw:", error.code, error.message);
    redirect("/trader?withdrawn=error");
  }
  redirect(`/trader?withdrawn=${encodeURIComponent(parsed.data.plot)}`);
}
