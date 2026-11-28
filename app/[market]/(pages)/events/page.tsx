import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/page-intro";
import { withNums } from "@/components/ui/num";
import { getMarketBySlug, getMarketEvents } from "@/lib/data";
import { eventsByDay } from "@/lib/markets/events";
import { marketPaths } from "@/lib/site";

/*
 * Every market's copy of this page is prerendered in full (generateStaticParams in
 * the market layout), so it reads params directly. See DECISIONS.md ("instant").
 * Events are listed in time order without a "past" mark: the page is static and
 * cached, and "now" is only ever computed in the browser.
 */
export const instant = false;

export const metadata: Metadata = { title: "What's on" };

/** /[market]/events: music, workshops and visits, day by day, in the market's own time. */
export default async function EventsPage({ params }: PageProps<"/[market]/events">) {
  const { market: slug } = await params;
  const market = await getMarketBySlug(slug);
  if (!market) notFound();
  const days = eventsByDay(await getMarketEvents(market), market.timezone);
  const paths = marketPaths(slug);

  return (
    <>
      <PageIntro title="What’s on">
        <p>
          Music, workshops and visits at {market.name}, day by day. Everything is free and happens during the{" "}
          <Link href={`${paths.visit}#hours`} className="underline underline-offset-4">
            opening hours
          </Link>
          .
        </p>
      </PageIntro>

      {days.length === 0 ? (
        <p className="max-w-prose">
          Nothing is planned yet; the market itself is open every day of the season.{" "}
          <Link href={paths.visit} className="underline underline-offset-4">
            Plan your visit
          </Link>
          .
        </p>
      ) : (
        <ol className="flex max-w-3xl flex-col gap-10">
          {days.map((day) => (
            <li key={day.date} className="flex flex-col gap-4">
              <h2 className="border-b-4 border-gold-500 pb-2 font-pixel text-2xl leading-tight">
                <time dateTime={day.date}>{withNums(day.label)}</time>
              </h2>
              <ul className="flex flex-col gap-4">
                {day.events.map((event) => (
                  <li key={event.id} className="px-frame m-1 grid gap-2 bg-snow-50 p-5 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-6">
                    <p className="text-lg font-bold tabular-nums">
                      <time dateTime={event.startsAt}>{event.time}</time>
                    </p>
                    <div className="flex flex-col gap-1">
                      <h3 className="font-pixel text-xl leading-tight">{event.title}</h3>
                      {event.locationNote ? <p className="text-wood-700">{event.locationNote}</p> : null}
                      {event.description ? <p className="max-w-prose">{event.description}</p> : null}
                    </div>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
