import type { MarketEvent } from "@/lib/data/types";

export type EventDay = {
  /** The date in the market's time zone, "2026-12-05". */
  date: string;
  /** "Saturday 5 December" */
  label: string;
  events: (MarketEvent & { time: string })[];
};

/**
 * Events grouped by the day they start on, in the market's own time zone (not
 * the server's or the visitor's), in time order, each with its local time range
 * ("17:00–18:00"). Pure, so the What's on page and the tests share one rule.
 */
export function eventsByDay(events: MarketEvent[], timeZone: string): EventDay[] {
  const dateOf = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const dayLabel = new Intl.DateTimeFormat("en-GB", { timeZone, weekday: "long", day: "numeric", month: "long" });
  const clock = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

  const days = new Map<string, EventDay>();
  for (const event of [...events].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))) {
    const start = new Date(event.startsAt);
    const date = dateOf.format(start);
    if (!days.has(date)) days.set(date, { date, label: dayLabel.format(start).replace(",", ""), events: [] });
    days.get(date)!.events.push({ ...event, time: `${clock.format(start)}–${clock.format(new Date(event.endsAt))}` });
  }
  return [...days.values()];
}
