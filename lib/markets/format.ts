const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function parts(isoDate: string) {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) throw new Error(`Expected YYYY-MM-DD, got "${isoDate}"`);
  return { y, m, d };
}

/**
 * A market's dates in plain UK English, with no repetition:
 * "4 to 20 December 2026", "28 November to 23 December 2026",
 * "28 December 2026 to 3 January 2027".
 */
export function formatDateRange(startsOn: string, endsOn: string): string {
  const a = parts(startsOn);
  const b = parts(endsOn);
  if (a.y !== b.y) return `${a.d} ${MONTHS[a.m - 1]} ${a.y} to ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
  if (a.m !== b.m) return `${a.d} ${MONTHS[a.m - 1]} to ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
  if (a.d !== b.d) return `${a.d} to ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
  return `${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
}

/** One date with its weekday, as on a market poster: "Tuesday 1 December". */
export function formatDay(isoDate: string): string {
  const { m, d } = parts(isoDate);
  const weekday = new Date(`${isoDate}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" });
  return `${weekday} ${d} ${MONTHS[m - 1]}`;
}

/** Opening ranges for a day, "12:00–20:00" or "10:00–13:00, 14:00–18:00"; no ranges means closed. */
export function formatRanges(ranges: { opens: string; closes: string }[]): string {
  return ranges.length ? ranges.map((r) => `${r.opens}–${r.closes}`).join(", ") : "Closed";
}
