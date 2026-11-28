import { z } from "zod";
import { faqRowSchema, marketFieldsSchema, openingHoursSchema, weekdays, type OpeningHours } from "@/lib/data/schemas";
import { paletteProblems } from "@/lib/theme/check";
import { palette } from "@/lib/theme/palette";

/*
 * Forms of the admin area. Each schema reads the flat FormData of its form,
 * reports errors under the field they belong to, and outputs exactly what the
 * matching database columns store; the row schemas in lib/data/schemas.ts
 * (the same rules the public site reads with) have the last word.
 */

const ticked = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

// ---------------------------------------------------------------- texts

export const marketTextsSchema = marketFieldsSchema.pick({
  name: true,
  tagline: true,
  description: true,
  hero_title: true,
  hero_subtitle: true,
  about: true,
  venue_name: true,
  address: true,
  travel_info: true,
  accessibility_info: true,
});

// ---------------------------------------------------------------- dates and hours

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** How many special-date rows the form shows: the existing ones plus one empty row to add another. */
export const MAX_EXCEPTIONS = 60;

type Raw = Record<string, unknown>;
const str = (raw: Raw, key: string) => (typeof raw[key] === "string" ? (raw[key] as string).trim() : "");
const on = (raw: Raw, key: string) => raw[key] === "on" || raw[key] === true;

/** Indexes of the special-date rows present in the form (ex_0_date, ex_1_date, …). */
function exceptionIndexes(raw: Raw): number[] {
  return Object.keys(raw)
    .map((k) => /^ex_(\d+)_date$/.exec(k)?.[1])
    .filter((i): i is string => i !== undefined)
    .map(Number)
    .sort((a, b) => a - b);
}

/**
 * The dates-and-hours form: the season, one opening range per weekday (or
 * closed), and special dates (closed, or different hours, with a note).
 * Errors are keyed by row: "starts_on", "mon", "ex_2".
 */
export const datesHoursSchema = z
  .record(z.string(), z.unknown())
  .superRefine((raw, ctx) => {
    const startsOn = str(raw, "starts_on");
    const endsOn = str(raw, "ends_on");
    if (!ISO_DATE.test(startsOn)) ctx.addIssue({ code: "custom", path: ["starts_on"], message: "Enter the first day" });
    if (!ISO_DATE.test(endsOn)) ctx.addIssue({ code: "custom", path: ["ends_on"], message: "Enter the last day" });
    if (ISO_DATE.test(startsOn) && ISO_DATE.test(endsOn) && endsOn < startsOn) {
      ctx.addIssue({ code: "custom", path: ["ends_on"], message: "The last day must be on or after the first day" });
    }

    for (const day of weekdays) {
      if (on(raw, `${day}_closed`)) continue;
      const opens = str(raw, `${day}_opens`);
      const closes = str(raw, `${day}_closes`);
      if (!CLOCK.test(opens) || !CLOCK.test(closes)) {
        ctx.addIssue({ code: "custom", path: [day], message: "Enter opening and closing times, or tick Closed" });
      } else if (opens >= closes) {
        ctx.addIssue({ code: "custom", path: [day], message: "Closing time must be after opening time" });
      }
    }

    const seen = new Set<string>();
    for (const i of exceptionIndexes(raw)) {
      const key = `ex_${i}`;
      const date = str(raw, `${key}_date`);
      if (on(raw, `${key}_remove`) || date === "") continue;
      if (!ISO_DATE.test(date)) {
        ctx.addIssue({ code: "custom", path: [key], message: "Enter a date" });
        continue;
      }
      if (seen.has(date)) ctx.addIssue({ code: "custom", path: [key], message: "This date is already listed" });
      seen.add(date);
      if (str(raw, `${key}_note`).length > 120) {
        ctx.addIssue({ code: "custom", path: [key], message: "Keep the note to 120 characters" });
      }
      if (!on(raw, `${key}_closed`)) {
        const opens = str(raw, `${key}_opens`);
        const closes = str(raw, `${key}_closes`);
        if (!CLOCK.test(opens) || !CLOCK.test(closes)) {
          ctx.addIssue({ code: "custom", path: [key], message: "Enter opening and closing times, or tick Closed" });
        } else if (opens >= closes) {
          ctx.addIssue({ code: "custom", path: [key], message: "Closing time must be after opening time" });
        }
      }
    }
  })
  .transform((raw): { starts_on: string; ends_on: string; opening_hours: OpeningHours } => {
    const range = (prefix: string) =>
      on(raw, `${prefix}_closed`) ? [] : [{ opens: str(raw, `${prefix}_opens`), closes: str(raw, `${prefix}_closes`) }];
    const weekly = Object.fromEntries(weekdays.map((d) => [d, range(d)])) as OpeningHours["weekly"];
    const exceptions = exceptionIndexes(raw)
      .filter((i) => !on(raw, `ex_${i}_remove`) && str(raw, `ex_${i}_date`) !== "")
      .map((i) => {
        const note = str(raw, `ex_${i}_note`);
        return { date: str(raw, `ex_${i}_date`), hours: range(`ex_${i}`), ...(note ? { note } : {}) };
      })
      .sort((a, b) => a.date.localeCompare(b.date));
    return { starts_on: str(raw, "starts_on"), ends_on: str(raw, "ends_on"), opening_hours: { weekly, exceptions } };
  })
  .pipe(
    z.object({
      starts_on: z.iso.date(),
      ends_on: z.iso.date(),
      opening_hours: openingHoursSchema,
    }),
  );

// ---------------------------------------------------------------- FAQ

export const faqFormSchema = z.object({
  audience: faqRowSchema.shape.audience,
  question: z.string().trim().min(1, "Enter the question").max(200, "Use at most 200 characters"),
  answer: z.string().trim().min(1, "Enter the answer").max(1500, "Use at most 1500 characters"),
  sort_order: z.coerce.number({ message: "Enter a number" }).int("Enter a whole number").min(0, "Use 0 or more").max(999, "Use 999 or less"),
  featured: ticked,
});

// ---------------------------------------------------------------- theme

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * The theme form: one colour per palette token, each with "use the default".
 * Saves only the tokens that differ from the default, and refuses any palette
 * that would push a text/background pair the UI uses below WCAG AA.
 */
export const themeFormSchema = z
  .record(z.string(), z.unknown())
  .superRefine((raw, ctx) => {
    for (const c of palette) {
      if (on(raw, `${c.token}_reset`)) continue;
      const value = str(raw, c.token);
      if (value !== "" && !HEX.test(value)) {
        ctx.addIssue({ code: "custom", path: [c.token], message: "Use a colour like #1e2f57" });
      }
    }
  })
  .transform((raw) => {
    const overrides: Record<string, string> = {};
    for (const c of palette) {
      const value = str(raw, c.token).toLowerCase();
      if (on(raw, `${c.token}_reset`) || value === "" || value === c.hex.toLowerCase()) continue;
      overrides[c.token] = value;
    }
    return overrides;
  })
  .superRefine((overrides, ctx) => {
    const problems = paletteProblems(overrides);
    if (problems.length > 0) {
      ctx.addIssue({
        code: "custom",
        path: ["palette"],
        message: `${problems.length} colour ${problems.length === 1 ? "pair is" : "pairs are"} too low in contrast: ${problems
          .map((p) => `${p.use} (${p.ratio.toFixed(1)}:1, needs ${p.min}:1)`)
          .join("; ")}.`,
      });
    }
  });
