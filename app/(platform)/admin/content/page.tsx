import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentShell } from "@/components/admin/content-shell";
import { TextsForm } from "@/components/admin/content-forms";
import { getMarketForEdit, resolveEditedMarket } from "@/lib/admin/server";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Market content: texts", robots: { index: false } };
export const instant = false;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

/** /admin/content: the market's texts. */
export default async function ContentTextsPage({ searchParams }: PageProps<"/admin/content">) {
  await requireAdmin("/admin/content");
  const { markets, market } = await resolveEditedMarket(one((await searchParams).market));
  const row = market ? await getMarketForEdit(market.slug) : null;
  if (!market || !row) notFound();
  return (
    <ContentShell markets={markets} market={market} section="texts">
      <TextsForm key={market.slug} slug={market.slug} texts={row} />
    </ContentShell>
  );
}
