/**
 * Platform-level settings and navigation for the white-label app.
 *
 * Market-specific content (name, dates, theme) must come from market data,
 * never from here. Until the data layer exists (Iteration 1), market pages
 * show a name derived from the slug.
 */
export const site = {
  name: "Seasonal Markets",
  description:
    "An interactive pixel-art map of a seasonal market: find stalls, plan your visit and apply for a plot.",
} as const;

export type NavItem = {
  href: string;
  label: string;
};

/** Paths of every page that belongs to one market, built from its slug. */
export function marketPaths(slug: string) {
  const base = `/${slug}`;
  return {
    home: base,
    stalls: `${base}/stalls`,
    stall: (stallSlug: string) => `${base}/stalls/${stallSlug}`,
    visit: `${base}/visit`,
    events: `${base}/events`,
    faq: `${base}/faq`,
    traders: `${base}/traders`,
    apply: (plotCode: string) => `${base}/apply/${encodeURIComponent(plotCode)}`,
  };
}

/** Header links on market pages. "For traders" becomes a button in Iteration 1. */
export function marketNav(slug: string): NavItem[] {
  const p = marketPaths(slug);
  return [
    { href: p.visit, label: "Visit" },
    { href: p.stalls, label: "Stalls" },
    { href: p.events, label: "What's on" },
    { href: p.faq, label: "FAQ" },
    { href: p.traders, label: "For traders" },
    { href: "/login", label: "Sign in" },
  ];
}

/** Footer links on market pages. */
export function marketFooterNav(slug: string): NavItem[] {
  return [
    { href: marketPaths(slug).faq, label: "FAQ" },
    { href: "/privacy", label: "Privacy" },
    { href: "/accessibility", label: "Accessibility" },
    { href: "/login", label: "Trader and organiser sign-in" },
  ];
}

/** Header links on shared pages (sign-in, trader, account, admin, legal). */
export const platformNav: readonly NavItem[] = [
  { href: "/trader", label: "My applications" },
  { href: "/account", label: "My data" },
  { href: "/admin", label: "Admin" },
  { href: "/login", label: "Sign in" },
];

/** Footer links on shared pages. */
export const platformFooterNav: readonly NavItem[] = [
  { href: "/privacy", label: "Privacy" },
  { href: "/accessibility", label: "Accessibility" },
];

/**
 * Temporary display name until market data exists: "winter-lights" → "Winter Lights".
 * Replaced by markets.name in Iteration 1.
 */
export function marketNameFromSlug(slug: string): string {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * True when `href` is the current page or one of its parents,
 * so "Stalls" stays highlighted on a stall's own page.
 * "/" only matches itself, otherwise it would be current everywhere.
 */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
