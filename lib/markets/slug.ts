import { z } from "zod";

/**
 * Top-level paths used by shared (non-market) pages and by the framework.
 * A market slug can never take one of these, otherwise its home page would
 * collide with e.g. /admin. The DB check constraint mirrors this list (Iteration 2).
 */
export const RESERVED_SLUGS = [
  "accessibility",
  "account",
  "admin",
  "api",
  "auth",
  "login",
  "privacy",
  "styleguide",
  "trader",
] as const;

/** lowercase words joined by single hyphens, 2–40 characters: "paisley", "winter-lights" */
export const marketSlugSchema = z
  .string()
  .min(2)
  .max(40)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, digits and single hyphens")
  .refine((slug) => !(RESERVED_SLUGS as readonly string[]).includes(slug), {
    message: "This slug is reserved for a shared page",
  });

export function isValidMarketSlug(value: string): boolean {
  return marketSlugSchema.safeParse(value).success;
}

/**
 * Validates DEFAULT_MARKET_SLUG, the market that "/" redirects to.
 * Throws a readable error so a misconfigured deploy fails at build time.
 */
export function parseDefaultMarketSlug(value: string | undefined): string {
  if (!value) {
    throw new Error(
      "DEFAULT_MARKET_SLUG is not set. Add it to .env.local (and to the Vercel and CI environments), e.g. DEFAULT_MARKET_SLUG=paisley.",
    );
  }
  const result = marketSlugSchema.safeParse(value);
  if (!result.success) {
    throw new Error(
      `DEFAULT_MARKET_SLUG "${value}" is not a valid market slug: ${result.error.issues[0]?.message}`,
    );
  }
  return result.data;
}

export function getDefaultMarketSlug(): string {
  return parseDefaultMarketSlug(process.env.DEFAULT_MARKET_SLUG);
}
