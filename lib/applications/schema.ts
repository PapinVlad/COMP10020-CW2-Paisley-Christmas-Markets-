import { z } from "zod";
import { emailSchema } from "@/lib/auth/schemas";
import { stallCategories } from "@/lib/theme/categories";

/*
 * The plot application form. The same schema runs in the browser (inline
 * errors) and in the Server Action; the limits mirror the CHECK constraints on
 * public.applications (supabase/migrations/…_schema.sql), so the database
 * rejects the same input even when this code is bypassed.
 */

export const APPLICATION_LIMITS = {
  name: 80,
  products: 12,
  product: 60,
  description: 1000,
} as const;

const requiredText = (label: string, max: number) =>
  z
    .string({ message: `Enter ${label}` })
    .trim()
    .min(1, `Enter ${label}`)
    .max(max, `Use at most ${max} characters`);

/** Same rule as the database: optional +, then 7–20 digits, spaces, brackets or hyphens, ending in a digit. */
export const PHONE_PATTERN = /^\+?[0-9(][0-9 ()-]{5,18}[0-9]$/;

const ticked = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

/** "One product per line" in the form; a list in the database. Blank lines are ignored. */
export function splitProducts(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export const applicationSchema = z.object({
  business_name: requiredText("the name of your business", APPLICATION_LIMITS.name),
  category: z.enum(stallCategories, { message: "Choose what you will sell" }),
  products: z
    .string({ message: "List at least one product" })
    .transform(splitProducts)
    .pipe(
      z
        .array(z.string().max(APPLICATION_LIMITS.product, `Keep each product to ${APPLICATION_LIMITS.product} characters`))
        .min(1, "List at least one product")
        .max(APPLICATION_LIMITS.products, `List at most ${APPLICATION_LIMITS.products} products, one per line`),
    ),
  description: z
    .string()
    .trim()
    .max(APPLICATION_LIMITS.description, `Use at most ${APPLICATION_LIMITS.description} characters`)
    .optional()
    .transform((v) => v ?? ""),
  contact_name: requiredText("your name", APPLICATION_LIMITS.name),
  email: emailSchema,
  phone: z
    .string({ message: "Enter a phone number" })
    .trim()
    .min(1, "Enter a phone number")
    .regex(PHONE_PATTERN, "Enter a phone number like 0141 496 0000 or +44 141 496 0000"),
  privacy: ticked.refine((v) => v, "Agree to this to send your application"),
  marketing: ticked,
});

/**
 * "My stall": what an approved trader may change. The same products rule as the
 * application; the description is the stall's, at most 400 characters
 * (CHECK on public.stalls), not the application's 1000.
 */
export const STALL_DESCRIPTION_MAX = 400;
export const stallEditSchema = z.object({
  description: z.string().trim().max(STALL_DESCRIPTION_MAX, `Use at most ${STALL_DESCRIPTION_MAX} characters`),
  products: applicationSchema.shape.products,
});

export type ApplicationInput = z.input<typeof applicationSchema>;
export type ApplicationData = z.output<typeof applicationSchema>;

export const applicationStatuses = ["pending", "approved", "rejected", "withdrawn"] as const;
export type ApplicationStatus = (typeof applicationStatuses)[number];
