import { z } from "zod";

/*
 * Validation for the sign-in, sign-up and password forms. The same schemas run
 * in the browser (inline errors) and in the server actions (the real check).
 * Supabase Auth enforces its own rules as well; the sign-up trigger refuses an
 * account without privacy policy consent.
 */

export const PASSWORD_MIN = 8;
/** bcrypt, which Supabase Auth uses, ignores everything after 72 bytes. */
export const PASSWORD_MAX = 72;

export const emailSchema = z
  .string({ message: "Enter your email address" })
  .trim()
  .min(1, "Enter your email address")
  .max(254, "That email address is too long")
  .pipe(z.email({ message: "Enter an email address like name@example.com" }))
  .transform((e) => e.toLowerCase());

const newPassword = z
  .string({ message: "Enter a password" })
  .min(1, "Enter a password")
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters`)
  .refine((p) => new TextEncoder().encode(p).length <= PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters`);

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string({ message: "Enter your password" }).min(1, "Enter your password"),
});

/** A checkbox in FormData is "on" when ticked and missing when not. */
const ticked = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export const signUpSchema = z.object({
  email: emailSchema,
  password: newPassword,
  privacy: ticked.refine((v) => v, "Accept the privacy policy to create an account"),
  marketing: ticked,
});

export const resetRequestSchema = z.object({ email: emailSchema });

export const newPasswordSchema = z
  .object({
    password: newPassword,
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The two passwords do not match" });

export type FieldErrors = Partial<Record<string, string>>;

/** The first message for each field, for showing under that field. */
export function fieldErrorsOf(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
