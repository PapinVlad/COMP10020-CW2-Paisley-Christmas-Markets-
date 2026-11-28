import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/page-intro";
import { StallDirectory } from "@/components/stall-directory";
import { getMarketBySlug, getMarketPlots } from "@/lib/data";

/*
 * Every market's copy of this page is prerendered in full (generateStaticParams in
 * the market layout), so it reads params directly and may block a navigation
 * rather than stream behind a Suspense boundary, which would hide the content
 * from visitors without JavaScript. See DECISIONS.md ("instant").
 */
export const instant = false;

export const metadata: Metadata = { title: "Stalls" };

/**
 * The stall directory: the market map or a list of stall cards, with a
 * category filter and search. Data comes from the market's plots and stalls,
 * so every market gets its own directory.
 */
export default async function StallsPage({ params }: PageProps<"/[market]/stalls">) {
  const { market: slug } = await params;
  const market = await getMarketBySlug(slug);
  if (!market) notFound();
  const plots = await getMarketPlots(market);
  const stallCount = plots.filter((p) => p.stall).length;

  return (
    <>
      <PageIntro title="Stalls">
        <p>
          {stallCount} huts at {market.name} this season. Look for a stall by name or by what it sells, or choose a
          hut on the map to see its counter.
        </p>
      </PageIntro>
      <StallDirectory marketSlug={slug} marketId={market.id} cols={market.map.cols} rows={market.map.rows} plots={plots} />
    </>
  );
}
