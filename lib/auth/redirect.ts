import { isValidMarketSlug } from "@/lib/markets/slug";

export type Role = "trader" | "admin";

/**
 * Where to go after signing in when no page asked for it:
 * organisers to the admin area, traders to their applications.
 */
export function homeForRole(role: Role): string {
  return role === "admin" ? "/admin" : "/trader";
}

/**
 * The ?next= value, if it is safe to redirect to: a path on this site.
 * Rejects absolute URLs, protocol-relative "//evil.com", backslash tricks
 * ("/\evil.com" is "//evil.com" to some browsers) and control characters,
 * so the sign-in page can never be used as an open redirect.
 */
export function safeNextPath(next: string | null | undefined): string | null {
  if (!next || next.length > 512) return null;
  if (!next.startsWith("/") || next.startsWith("//")) return null;
  if (/[\\\u0000-\u001f\u007f]/.test(next)) return null;
  try {
    const url = new URL(next, "https://markthalle.invalid");
    if (url.origin !== "https://markthalle.invalid") return null;
    if (url.pathname.startsWith("/login") || url.pathname.startsWith("/auth/")) return null;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

/** If ?next= points at a plot application, which market and plot. */
export function applyTarget(next: string | null): { marketSlug: string; plotCode: string } | null {
  if (!next) return null;
  const match = /^\/([^/?#]+)\/apply\/([^/?#]+)\/?(?:[?#].*)?$/.exec(next);
  if (!match) return null;
  const [, marketSlug, rawCode] = match;
  let plotCode: string;
  try {
    plotCode = decodeURIComponent(rawCode);
  } catch {
    return null;
  }
  if (!isValidMarketSlug(marketSlug) || !/^[A-Z][0-9]{1,2}$/.test(plotCode)) return null;
  return { marketSlug, plotCode };
}

/** The /login URL that returns to `next` afterwards. */
export function loginPath(next?: string | null, mode?: "signup"): string {
  const params = new URLSearchParams();
  if (mode) params.set("mode", mode);
  const safe = safeNextPath(next);
  if (safe) params.set("next", safe);
  const query = params.toString();
  return query ? `/login?${query}` : "/login";
}
