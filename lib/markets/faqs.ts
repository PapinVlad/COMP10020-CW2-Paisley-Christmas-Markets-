import type { Faq } from "@/lib/data/types";

const AUDIENCES = [
  { audience: "visitor", title: "For visitors" },
  { audience: "trader", title: "For traders" },
] as const;

export type FaqGroup = { audience: Faq["audience"]; title: string; faqs: Faq[] };

/**
 * FAQs grouped by audience, visitors first, each group in the organiser's
 * sort order. Audiences with no questions are left out, so the page never
 * shows an empty heading.
 */
export function faqsByAudience(faqs: Faq[]): FaqGroup[] {
  return AUDIENCES.map(({ audience, title }) => ({
    audience,
    title,
    faqs: faqs.filter((f) => f.audience === audience).sort((a, b) => a.sortOrder - b.sortOrder),
  })).filter((g) => g.faqs.length > 0);
}
