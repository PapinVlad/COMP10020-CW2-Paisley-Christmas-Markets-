import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Garland } from "@/components/garland";
import { Hero } from "@/components/hero/hero";
import { OpenStatus } from "@/components/hero/open-status";
import { FaqList } from "@/components/faq-list";
import { MarketMap } from "@/components/market-map";
import { SpecialDates, WeeklyHours } from "@/components/opening-hours";
import { ButtonLink } from "@/components/ui/button";
import { getMarketBySlug, getMarketFaqs, getMarketPlots } from "@/lib/data";
import { formatDateRange } from "@/lib/markets/format";
import { marketPaths } from "@/lib/site";

/*
 * Like the market layout, the home page may block a navigation (Cache Components
 * "instant" check) instead of wrapping itself in <Suspense>: with a boundary here
 * the prerendered HTML streamed a fallback and swapped the content in by script,
 * so the page was blank without JavaScript. See DECISIONS.md.
 */
export const instant = false;

/**
 * The market home page, top to bottom: hero, about, the map, opening hours,
 * an FAQ preview and a band for traders. Every word comes from the market's
 * data, so another market gets its own home page with no code changes.
 */
export default async function MarketHomePage({ params }: PageProps<"/[market]">) {
  const { market: slug } = await params;
  const market = await getMarketBySlug(slug);
  if (!market) notFound();
  const [plots, faqs] = await Promise.all([getMarketPlots(market), getMarketFaqs(market)]);
  const paths = marketPaths(slug);
  const stallCount = plots.filter((p) => p.stall).length;
  const freeCount = plots.filter((p) => p.status === "free").length;
  const featured = faqs.filter((f) => f.audience === "visitor" && f.featured).slice(0, 5);

  return (
    <>
      <Hero market={market} />

      <Section id="about" title={`About ${market.name}`}>
        <div className="grid gap-10 lg:grid-cols-[3fr_2fr]">
          <div className="flex max-w-prose flex-col gap-4 text-lg">
            {market.about.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </div>
          <dl className="grid content-start gap-4 sm:grid-cols-3 lg:grid-cols-1">
            <Fact term="Stalls this season" value={String(stallCount)} detail={`${market.venueName}, ${formatDateRange(market.startsOn, market.endsOn)}`} />
            {market.highlights.slice(0, 2).map((h) => (
              <Fact key={h.title} term={h.title} detail={h.text} />
            ))}
          </dl>
        </div>
      </Section>

      <Section id="map" title="The market map" tone="shade" garland>
        <p className="mb-6 max-w-prose">
          Choose a hut to see what it sells. Free plots are marked with a sign: traders can claim one.
        </p>
        <MarketMap marketSlug={slug} marketId={market.id} cols={market.map.cols} rows={market.map.rows} plots={plots} />
      </Section>

      <Section id="hours" title="Opening hours" garland>
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            <OpenStatus
              tone="snow"
              timezone={market.timezone}
              startsOn={market.startsOn}
              endsOn={market.endsOn}
              openingHours={market.openingHours}
            />
            <p>{formatDateRange(market.startsOn, market.endsOn)}</p>
            <WeeklyHours hours={market.openingHours} />
          </div>
          <SpecialDates hours={market.openingHours} />
        </div>
        <p className="mt-8">
          <Link href={paths.visit} className="underline underline-offset-4">
            Getting here, parking and accessibility
          </Link>
        </p>
      </Section>

      {featured.length ? (
        <Section id="faq" title="Questions visitors ask" tone="shade" garland>
          <FaqList faqs={featured} />
          <p className="mt-6">
            <Link href={paths.faq} className="underline underline-offset-4">
              All questions, for visitors and traders
            </Link>
          </p>
        </Section>
      ) : null}

      <section aria-labelledby="traders-title" className="on-night relative border-t-8 border-wood-900 bg-night-800 text-snow-50">
        <Garland id="traders-garland" variant="swag" className="absolute inset-x-0 top-0" />
        <div className="relative mx-auto flex max-w-6xl flex-col items-start gap-5 px-4 py-14">
          <h2 id="traders-title" className="font-pixel text-3xl">
            Want a stall?
          </h2>
          <p className="max-w-prose text-lg">
            {freeCount > 0
              ? `${freeCount} ${freeCount === 1 ? "hut is" : "huts are"} still free. Pick one on the map and apply in a few minutes.`
              : "Every hut is taken this season. Join the list for next year."}
          </p>
          <div className="flex flex-wrap gap-4">
            <ButtonLink href={paths.traders}>For traders</ButtonLink>
            {freeCount > 0 ? (
              <ButtonLink href="#map" variant="plank">
                See free plots
              </ButtonLink>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}

function Section({
  id,
  title,
  tone = "snow",
  garland = false,
  children,
}: {
  id: string;
  title: string;
  tone?: "snow" | "shade";
  /** A swag of string lights hanging from the section's timber beam: a divider between the big blocks. */
  garland?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`relative scroll-mt-4 border-t-4 border-wood-900 ${tone === "shade" ? "snow-pattern bg-snow-200" : ""}`}
    >
      {garland ? <Garland id={`${id}-garland`} variant="swag" className="absolute inset-x-0 top-0" /> : null}
      <div className="relative mx-auto max-w-6xl px-4 py-14">
        <h2 id={`${id}-title`} className="mb-6 font-pixel text-3xl text-balance">
          {title}
        </h2>
        {children}
      </div>
    </section>
  );
}

function Fact({ term, value, detail }: { term: string; value?: string; detail: string }) {
  return (
    <div className="px-frame m-1 flex flex-col gap-1 bg-snow-50 p-4">
      <dt className="font-pixel text-lg">{term}</dt>
      {value ? <dd className="font-sans text-5xl leading-none font-bold text-wine-700">{value}</dd> : null}
      <dd className="text-base text-wood-700">{detail}</dd>
    </div>
  );
}
