import type { OpeningHours } from "@/lib/data/schemas";
import { weekdays } from "@/lib/data/schemas";
import { formatDay, formatRanges } from "@/lib/markets/format";
import { hoursOn } from "@/lib/markets/hours";

const DAY_NAMES = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" } as const;

/** The usual week, one row per day. Used on the home page and the visit page. */
export function WeeklyHours({ hours }: { hours: OpeningHours }) {
  return (
    <table className="w-full max-w-md border-collapse text-left tabular-nums">
      <caption className="sr-only">Usual opening hours by day</caption>
      <tbody>
        {weekdays.map((day) => (
          <tr key={day} className="border-b-2 border-snow-200">
            <th scope="row" className="py-2 pr-6 font-pixel font-normal">
              {DAY_NAMES[day]}
            </th>
            <td className="py-2">{formatRanges(hours.weekly[day])}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Days that differ from the usual week (late openings, closures), in date order, with the organiser's note. */
export function SpecialDates({ hours, headingLevel = 3 }: { hours: OpeningHours; headingLevel?: 2 | 3 }) {
  if (!hours.exceptions.length) return null;
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const dates = [...hours.exceptions].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div className="flex flex-col gap-3">
      <Heading className={`font-pixel ${headingLevel === 2 ? "text-3xl" : "text-xl"}`}>Special dates</Heading>
      <ul className="flex flex-col gap-3">
        {dates.map((e) => (
          <li key={e.date} className="flex flex-col border-b-2 border-snow-200 pb-3">
            <span className="font-bold">{formatDay(e.date)}</span>
            <span>
              {formatRanges(hoursOn(hours, e.date).ranges)}
              {e.note ? <span className="text-wood-700"> · {e.note}</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
