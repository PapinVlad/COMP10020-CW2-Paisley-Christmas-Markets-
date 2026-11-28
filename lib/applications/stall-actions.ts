"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { stallEditSchema } from "@/lib/applications/schema";
import { fieldErrorsOf, type FieldErrors } from "@/lib/auth/schemas";
import { loginPath } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type StallFormState = { fieldErrors?: FieldErrors; formError?: string; notice?: string; values?: Record<string, string> };

/**
 * An approved trader updates their stall's description and products.
 * RLS lets them update only their own stall, and the column grants only these
 * two columns; the stall's public pages are refreshed at once (updateTag).
 */
export async function saveMyStall(stallId: string, _prev: StallFormState, form: FormData): Promise<StallFormState> {
  const user = await getCurrentUser();
  if (!user) redirect(loginPath("/trader/stall"));
  const values = { description: String(form.get("description") ?? ""), products: String(form.get("products") ?? "") };
  if (!z.uuid().safeParse(stallId).success) return { formError: "Unknown stall.", values };
  const parsed = stallEditSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrorsOf(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stalls")
    .update(parsed.data)
    .eq("id", stallId)
    .select("markets(slug)");
  if (error || !data?.length) {
    if (error) console.error("[my stall] update:", error.code, error.message);
    return { formError: "Your stall could not be saved. Try again in a moment.", values };
  }
  const slug = (data[0].markets as unknown as { slug: string } | null)?.slug;
  if (slug) {
    updateTag("markets");
    updateTag(`market:${slug}`);
  }
  return { notice: "Saved. Visitors see the new details on the map and your stall page now." };
}
