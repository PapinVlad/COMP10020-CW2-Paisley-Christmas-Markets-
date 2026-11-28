import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentShell } from "@/components/admin/content-shell";
import { HoursForm } from "@/components/admin/content-forms";
import { getMarketForEdit, resolveEditedMarket } from "@/lib/admin/server";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Market content: dates and hours", robots: { index: false } };
export const instant = false;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

/** /admin/content/hours: season dates, weekly hours and special dates. */
export default async function ContentHoursPage({ searchParams }: PageProps<"/admin/content/hours">) {
  await requireAdmin("/admin/content/hours");
  const { markets, market } = await resolveEditedMarket(one((await searchParams).market));
  const row = market ? await getMarketForEdit(market.slug) : null;
  if (!market || !row) notFound();
  return (
    <ContentShell markets={markets} market={market} section="dates and hours">
      {/* Keyed by market only: a save keeps its "Saved" message, and the re-render adds the new empty row. */}
      <HoursForm
        key={market.slug}
        slug={market.slug}
        startsOn={row.starts_on}
        endsOn={row.ends_on}
        hours={row.opening_hours}
      />
    </ContentShell>
  );
}
