import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FreePlotLinks } from "@/components/free-plot-links";
import { PageIntro } from "@/components/page-intro";
import { PageSection } from "@/components/page-section";
import { ButtonLink } from "@/components/ui/button";
import { Num } from "@/components/ui/num";
import { getMarketBySlug, getMarketPlots } from "@/lib/data";
import { marketPaths } from "@/lib/site";

/*
 * Every market's copy of this page is prerendered in full (generateStaticParams in
 * the market layout), so it reads params directly and may block a navigation
 * rather than stream behind a Suspense boundary, which would hide the content
 * from visitors without JavaScript. See DECISIONS.md ("instant").
 */
export const instant = false;

export const metadata: Metadata = { title: "For traders" };

const STEPS = [
  {
    title: "Pick a free plot",
    text: "Choose a free hut on the market map. Every plot has a code, such as A3, so you know exactly which one you are asking for.",
  },
  {
    title: "Sign in and apply",
    text: "Create an account or sign in, then tell the organisers about your business and what you will sell. It takes a few minutes.",
  },
  {
    title: "Hear back",
    text: "The organisers review every application. Follow its status under My applications; once it is approved, your stall appears on the map.",
  },
];

/**
 * The pitch to traders: why trade here, plot types and fees, how to apply,
 * the rules, and the plots still free. The market's own words come from its
 * trader_info; the three steps are the platform's, the same for every market.
 */
export default async function TradersPage({ params }: PageProps<"/[market]/traders">) {
  const { market: slug } = await params;
  const market = await getMarketBySlug(slug);
  if (!market) notFound();
  const plots = await getMarketPlots(market);
  const free = plots.filter((p) => p.status === "free");
  const info = market.traderInfo;
  const paths = marketPaths(slug);

  return (
    <>
      <PageIntro title="For traders">{info.intro ? <p>{info.intro}</p> : null}</PageIntro>

      <div className="flex flex-wrap gap-4">
        {free.length ? <ButtonLink href="#free-plots">See the free plots</ButtonLink> : null}
        <ButtonLink href={`${paths.faq}#traders`} variant="plank">
          Questions traders ask
        </ButtonLink>
      </div>

      {info.reasons.length ? (
        <PageSection id="why" title={`Why trade at ${market.name}`}>
          <ul className="grid gap-8 md:grid-cols-3">
            {info.reasons.map((r) => (
              <li key={r.title} className="flex flex-col gap-2 border-t-4 border-gold-500 pt-4">
                <h3 className="font-pixel text-xl leading-tight">{r.title}</h3>
                <p>{r.text}</p>
              </li>
            ))}
          </ul>
        </PageSection>
      ) : null}

      {info.plotTypes.length ? (
        <PageSection id="plots" title="Plots and fees">
          <ul className="grid gap-6 md:grid-cols-2">
            {info.plotTypes.map((t) => (
              <li key={t.name} className="px-frame m-1 flex flex-col bg-snow-50">
                <div aria-hidden="true" className="canopy-stripes h-3" />
                <div className="flex flex-col gap-3 p-5">
                  <h3 className="font-pixel text-2xl leading-tight">{t.name}</h3>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                    <dt className="text-wood-700">Size</dt>
                    <dd>{t.size}</dd>
                    <dt className="text-wood-700">Fee</dt>
                    <dd className="font-bold">{t.fee}</dd>
                  </dl>
                  {t.includes.length ? (
                    <div>
                      <h4 className="font-pixel text-lg">Included</h4>
                      <ul className="mt-1 flex flex-col gap-1">
                        {t.includes.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <span aria-hidden="true" className="mt-2.5 inline-block size-2 shrink-0 bg-gold-500" />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </PageSection>
      ) : null}

      <PageSection id="how" title="How to apply, in three steps">
        <ol className="grid gap-8 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span aria-hidden="true" className="font-display text-6xl leading-none text-wine-700">
                {i + 1}
              </span>
              <div className="flex flex-col gap-2">
                <h3 className="font-pixel text-xl leading-tight">{s.title}</h3>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </PageSection>

      {info.rules.length ? (
        <PageSection id="rules" title="The rules" layout="split">
          <ul className="flex max-w-prose flex-col gap-3">
            {info.rules.map((rule) => (
              <li key={rule} className="flex items-start gap-3">
                <span aria-hidden="true" className="mt-2.5 inline-block size-2 shrink-0 bg-wine-700" />
                {rule}
              </li>
            ))}
          </ul>
        </PageSection>
      ) : null}

      <PageSection
        id="free-plots"
        title={
          free.length ? (
            <>
              <Num>{free.length}</Num> {free.length === 1 ? "plot is" : "plots are"} free
            </>
          ) : (
            "Every plot is taken"
          )
        }
      >
        {free.length ? (
          <div className="flex flex-col gap-5">
            <p className="max-w-prose">
              Claim one straight away, or see where each one stands on the map before you choose.
            </p>
            <FreePlotLinks codes={free.map((p) => p.code)} marketSlug={slug} />
            <p>
              <Link href={paths.stalls} className="inline-flex min-h-11 items-center underline underline-offset-4">
                See the free plots on the market map
              </Link>
            </p>
          </div>
        ) : (
          <p className="max-w-prose">
            All the plots are let this season. Read the{" "}
            <Link href={`${paths.faq}#traders`} className="underline underline-offset-4">
              questions traders ask
            </Link>{" "}
            and check back next year.
          </p>
        )}
      </PageSection>
    </>
  );
}
