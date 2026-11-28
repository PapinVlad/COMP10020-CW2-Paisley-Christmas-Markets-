import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentShell } from "@/components/admin/content-shell";
import { ThemeForm } from "@/components/admin/content-forms";
import { getMarketForEdit, resolveEditedMarket } from "@/lib/admin/server";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Market content: theme", robots: { index: false } };
export const instant = false;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

/** /admin/content/theme: the market's palette, with a live contrast check. */
export default async function ContentThemePage({ searchParams }: PageProps<"/admin/content/theme">) {
  await requireAdmin("/admin/content/theme");
  const { markets, market } = await resolveEditedMarket(one((await searchParams).market));
  const row = market ? await getMarketForEdit(market.slug) : null;
  if (!market || !row) notFound();
  return (
    <ContentShell markets={markets} market={market} section="theme">
      <ThemeForm key={market.slug} slug={market.slug} overrides={row.theme.palette} />
    </ContentShell>
  );
}
