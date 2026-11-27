import type { ReactNode } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Hero } from "@/components/hero/hero";
import { OpenStatus } from "@/components/hero/open-status";
import { MarketMap } from "@/components/market-map";
import { ButtonLink } from "@/components/ui/button";
import { getMarketBySlug, getMarketFaqs, getMarketPlots } from "@/lib/data";
import { weekdays } from "@/lib/data/schemas";
import { formatDateRange } from "@/lib/markets/format";
import { hoursOn } from "@/lib/markets/hours";
import { marketPaths } from "@/lib/site";

const DAY_NAMES = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" } as const;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function formatDay(iso: string) {
  const [, m, d] = iso.split("-").map(Number);
  const weekday = new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });
  return `${weekday} ${d} ${MONTHS[m - 1]}`;
}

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

      <Section id="map" title="The market map" tone="shade">
        <p className="mb-6 max-w-prose">
          Choose a hut to see what it sells. Free plots are marked with a sign: traders can claim one.
        </p>
        <MarketMap marketSlug={slug} cols={market.map.cols} rows={market.map.rows} plots={plots} />
      </Section>

      <Section id="hours" title="Opening hours">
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
            <table className="w-full max-w-md border-collapse text-left tabular-nums">
              <caption className="sr-only">Usual opening hours by day</caption>
              <tbody>
                {weekdays.map((day) => {
                  const ranges = market.openingHours.weekly[day];
                  return (
                    <tr key={day} className="border-b-2 border-snow-200">
                      <th scope="row" className="py-2 pr-6 font-pixel font-normal">
                        {DAY_NAMES[day]}
                      </th>
                      <td className="py-2">{ranges.length ? ranges.map((r) => `${r.opens}–${r.closes}`).join(", ") : "Closed"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {market.openingHours.exceptions.length ? (
            <div className="flex flex-col gap-3">
              <h3 className="font-pixel text-xl">Special dates</h3>
              <ul className="flex flex-col gap-3">
                {market.openingHours.exceptions.map((e) => {
                  const ranges = hoursOn(market.openingHours, e.date).ranges;
                  return (
                    <li key={e.date} className="flex flex-col border-b-2 border-snow-200 pb-3">
                      <span className="font-pixel">{formatDay(e.date)}</span>
                      <span>
                        {ranges.length ? ranges.map((r) => `${r.opens}–${r.closes}`).join(", ") : "Closed"}
                        {e.note ? <span className="text-wood-700"> · {e.note}</span> : null}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>
        <p className="mt-8">
          <Link href={paths.visit} className="underline underline-offset-4">
            Getting here, parking and accessibility
          </Link>
        </p>
      </Section>

      {featured.length ? (
        <Section id="faq" title="Questions visitors ask" tone="shade">
          <div className="flex max-w-3xl flex-col gap-3">
            {featured.map((f) => (
              <details key={f.id} className="faq-item px-frame m-1 bg-snow-50">
                <summary className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-3 font-pixel text-lg">
                  {f.question}
                </summary>
                <p className="max-w-prose px-4 pb-4">{f.answer}</p>
              </details>
            ))}
          </div>
          <p className="mt-6">
            <Link href={paths.faq} className="underline underline-offset-4">
              All questions, for visitors and traders
            </Link>
          </p>
        </Section>
      ) : null}

      <section aria-labelledby="traders-title" className="on-night border-t-8 border-wood-900 bg-night-800 text-snow-50">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-5 px-4 py-14">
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
  children,
}: {
  id: string;
  title: string;
  tone?: "snow" | "shade";
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`scroll-mt-4 border-t-4 border-wood-900 ${tone === "shade" ? "bg-snow-200" : ""}`}
    >
      <div className="mx-auto max-w-6xl px-4 py-14">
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
      {value ? <dd className="font-pixel text-5xl leading-none text-wine-700">{value}</dd> : null}
      <dd className="text-base text-wood-700">{detail}</dd>
    </div>
  );
}
