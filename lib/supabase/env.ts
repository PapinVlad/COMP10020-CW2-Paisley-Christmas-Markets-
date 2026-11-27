import { z } from "zod";

/**
 * Public Supabase settings. Both values are safe to send to the browser:
 * the publishable key only grants what Row Level Security allows.
 * The secret (service-role) key must never be read here.
 */
const publicEnvSchema = z.object({
  url: z.url({ message: "NEXT_PUBLIC_SUPABASE_URL must be a valid URL" }),
  publishableKey: z
    .string({ message: "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not set" })
    .min(1, { message: "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not set" }),
});

export type SupabasePublicEnv = z.infer<typeof publicEnvSchema>;

/** Validates raw env values and throws one readable error listing every problem. */
export function parseSupabasePublicEnv(raw: {
  url: string | undefined;
  publishableKey: string | undefined;
}): SupabasePublicEnv {
  const result = publicEnvSchema.safeParse(raw);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => issue.message).join("; ");
    throw new Error(
      `Supabase is not configured: ${problems}. Copy .env.local.example to .env.local and fill it in.`,
    );
  }
  return result.data;
}

/**
 * Reads the public Supabase env vars.
 * Next.js only inlines NEXT_PUBLIC_* values into browser code when they are
 * written out literally like this, so do not refactor to process.env[name].
 */
export function getSupabasePublicEnv(): SupabasePublicEnv {
  return parseSupabasePublicEnv({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}
