/**
 * Platform-level settings and navigation for the white-label app.
 *
 * Market-specific content (name, dates, theme) must come from market data,
 * never from here: it comes from the data layer (lib/data).
 */
export const site = {
  name: "Markthalle",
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

/** Header links on market pages; "For traders" is the highlighted call to action. */
export function marketNav(slug: string): { nav: NavItem[]; cta: NavItem; account: NavItem } {
  const p = marketPaths(slug);
  return {
    nav: [
      { href: p.visit, label: "Visit" },
      { href: p.stalls, label: "Stalls" },
      { href: p.events, label: "What’s on" },
      { href: p.faq, label: "FAQ" },
    ],
    cta: { href: p.traders, label: "For traders" },
    account: { href: "/login", label: "Sign in" },
  };
}

/** Header links on shared pages (sign-in, trader, account, admin, legal). */
export const platformNav: readonly NavItem[] = [
  { href: "/trader", label: "My applications" },
  { href: "/account", label: "My data" },
  { href: "/admin", label: "Admin" },
];
export const platformAccount: NavItem = { href: "/login", label: "Sign in" };

/**
 * True when `href` is the current page or one of its parents,
 * so "Stalls" stays highlighted on a stall's own page.
 * "/" only matches itself, otherwise it would be current everywhere.
 */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
