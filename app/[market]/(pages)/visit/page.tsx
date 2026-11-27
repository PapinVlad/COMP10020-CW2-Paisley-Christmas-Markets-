import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OpenStatus } from "@/components/hero/open-status";
import { SpecialDates, WeeklyHours } from "@/components/opening-hours";
import { PageIntro } from "@/components/page-intro";
import { PageSection } from "@/components/page-section";
import { getMarketBySlug } from "@/lib/data";
import { formatDateRange } from "@/lib/markets/format";
import { mapSearchUrl } from "@/lib/markets/location";
import { marketPaths } from "@/lib/site";

/*
 * Every market's copy of this page is prerendered in full (generateStaticParams in
 * the market layout), so it reads params directly and may block a navigation
 * rather than stream behind a Suspense boundary, which would hide the content
 * from visitors without JavaScript. See DECISIONS.md ("instant").
 */
export const instant = false;

export const metadata: Metadata = { title: "Plan your visit" };

/**
 * Everything a visitor needs before setting off: when, where, how to get
 * there and how accessible it is. Every word comes from the market's data.
 */
export default async function VisitPage({ params }: PageProps<"/[market]/visit">) {
  const { market: slug } = await params;
  const market = await getMarketBySlug(slug);
  if (!market) notFound();
  const paths = marketPaths(slug);
  const dates = formatDateRange(market.startsOn, market.endsOn);

  return (
    <>
      <PageIntro title="Plan your visit">
        <p>
          {market.name} runs from {dates} at {market.venueName}. Here is when it is open, how to get there and how easy it is to get around.
        </p>
      </PageIntro>

      <PageSection id="hours" title="Opening hours">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            <OpenStatus
              tone="snow"
              timezone={market.timezone}
              startsOn={market.startsOn}
              endsOn={market.endsOn}
              openingHours={market.openingHours}
            />
            <p>{dates}</p>
            <WeeklyHours hours={market.openingHours} />
          </div>
          <SpecialDates hours={market.openingHours} />
        </div>
      </PageSection>

      <PageSection id="where" title="Where" layout="split">
        <div className="flex flex-col gap-3">
          <address className="font-pixel text-xl not-italic">
            {market.venueName}
            <br />
            <span className="font-sans text-lg">{market.address}</span>
          </address>
          <p>
            <a href={mapSearchUrl(market.address)} className="inline-flex min-h-11 items-center underline underline-offset-4">
              Open {market.venueName} in OpenStreetMap
            </a>
          </p>
        </div>
      </PageSection>

      {market.travelInfo ? (
        <PageSection id="getting-here" title="Getting here" layout="split">
          <p className="max-w-prose">{market.travelInfo}</p>
        </PageSection>
      ) : null}

      {market.accessibilityInfo ? (
        <PageSection id="accessibility" title="Accessibility" layout="split">
          <p className="max-w-prose">{market.accessibilityInfo}</p>
        </PageSection>
      ) : null}

      <PageSection id="more" title="Anything else?" layout="split">
        <p className="max-w-prose">
          See{" "}
          <Link href={paths.faq} className="underline underline-offset-4">
            the questions visitors ask
          </Link>
          , or{" "}
          <Link href={paths.stalls} className="underline underline-offset-4">
            find a stall before you go
          </Link>
          .
        </p>
      </PageSection>
    </>
  );
}
