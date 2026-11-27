import type { OpeningHours, Weekday } from "@/lib/data/schemas";
import { weekdays } from "@/lib/data/schemas";

/*
 * Opening hours: pure functions, so they are easy to test and run the same
 * on the server and in the browser. All times are wall-clock times in the
 * market's own timezone (Europe/London for both demo markets).
 */

const DAY_SHORT: Record<Weekday, string> = {
  mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun",
};
const DAY_LONG: Record<Weekday, string> = {
  mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday",
};
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

type Range = { opens: string; closes: string };

function rangesLabel(ranges: Range[]): string {
  return ranges.length ? ranges.map((r) => `${r.opens}–${r.closes}`).join(", ") : "Closed";
}

/**
 * The weekly timetable with neighbouring days that share hours grouped:
 * [{ days: "Mon–Wed", hours: "12:00–20:00" }, { days: "Sun", hours: "11:00–18:00" }]
 */
export function groupWeeklyHours(weekly: OpeningHours["weekly"]): { days: string; hours: string }[] {
  const groups: { from: Weekday; to: Weekday; hours: string }[] = [];
  for (const day of weekdays) {
    const hours = rangesLabel(weekly[day]);
    const last = groups.at(-1);
    if (last && last.hours === hours) last.to = day;
    else groups.push({ from: day, to: day, hours });
  }
  return groups.map((g) => ({
    days: g.from === g.to ? DAY_SHORT[g.from] : `${DAY_SHORT[g.from]}–${DAY_SHORT[g.to]}`,
    hours: g.hours,
  }));
}

/** Wall-clock date and time of `now` in a timezone. */
export function localParts(now: Date, timeZone: string) {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short",
  });
  const p = Object.fromEntries(fmt.formatToParts(now).map((x) => [x.type, x.value]));
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    time: `${p.hour}:${p.minute}`,
    weekday: p.weekday.toLowerCase().slice(0, 3) as Weekday,
  };
}

function addDays(isoDate: string, n: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function weekdayOf(isoDate: string): Weekday {
  return weekdays[(new Date(`${isoDate}T12:00:00Z`).getUTCDay() + 6) % 7];
}

/** Hours on a given date: an exception for that date wins over the weekly timetable. */
export function hoursOn(hours: OpeningHours, isoDate: string): { ranges: Range[]; note?: string } {
  const exception = hours.exceptions.find((e) => e.date === isoDate);
  if (exception) return { ranges: exception.hours, note: exception.note };
  return { ranges: hours.weekly[weekdayOf(isoDate)] };
}

export type OpenStatus =
  | { state: "open"; label: string; closes: string }
  | { state: "closed"; label: string };

type Season = { startsOn: string; endsOn: string; timezone: string; openingHours: OpeningHours };

function dayName(date: string, today: string): string {
  if (date === today) return "today";
  if (date === addDays(today, 1)) return "tomorrow";
  const [, m, d] = date.split("-").map(Number);
  return addDays(today, 6) >= date ? `on ${DAY_LONG[weekdayOf(date)]}` : `on ${d} ${MONTHS[m - 1]}`;
}

/**
 * "Open now until 21:00", "Opens today at 12:00", "Opens tomorrow at 11:00",
 * "Opens on Friday at 16:00", "Opens on 28 November at 12:00" or "Closed for the season".
 */
export function openStatus(market: Season, now: Date): OpenStatus {
  const { date: today, time } = localParts(now, market.timezone);
  if (today > market.endsOn) return { state: "closed", label: "Closed for the season" };

  if (today >= market.startsOn) {
    const current = hoursOn(market.openingHours, today).ranges.find((r) => r.opens <= time && time < r.closes);
    if (current) return { state: "open", label: `Open now until ${current.closes}`, closes: current.closes };
  }

  // Next opening: later today, or the first day (within 60) that has hours.
  let date = today < market.startsOn ? market.startsOn : today;
  for (let i = 0; i < 60 && date <= market.endsOn; i++, date = addDays(date, 1)) {
    const next = hoursOn(market.openingHours, date).ranges.find((r) => date !== today || r.opens > time);
    if (next) return { state: "closed", label: `Opens ${dayName(date, today)} at ${next.opens}` };
  }
  return { state: "closed", label: "Closed for the season" };
}
