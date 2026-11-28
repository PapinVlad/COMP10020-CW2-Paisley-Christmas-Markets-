// @vitest-environment node
import { describe, expect, it } from "vitest";
import db from "@/mock/db.json";
import { datesHoursSchema, faqFormSchema, marketTextsSchema, themeFormSchema } from "@/lib/admin/schemas";
import { fieldErrorsOf } from "@/lib/auth/schemas";
import { marketRowSchema, weekdays } from "@/lib/data/schemas";
import { effectivePalette, paletteProblems } from "@/lib/theme/check";
import { palette } from "@/lib/theme/palette";

const week = (opens = "11:00", closes = "21:00") =>
  Object.fromEntries(weekdays.flatMap((d) => [[`${d}_opens`, opens], [`${d}_closes`, closes]]));

describe("datesHoursSchema", () => {
  const base = { starts_on: "2026-11-28", ends_on: "2026-12-23", ...week() };

  it("builds the opening_hours JSON the public site reads", () => {
    const out = datesHoursSchema.parse({
      ...base,
      sun_closed: "on",
      ex_1_date: "2026-12-05",
      ex_1_opens: "10:00",
      ex_1_closes: "22:00",
      ex_1_note: "Lights switch-on",
      ex_0_date: "2026-12-01",
      ex_0_closed: "on",
      ex_2_date: "", // the empty "add another" row
    });
    expect(out.starts_on).toBe("2026-11-28");
    expect(out.opening_hours.weekly.mon).toEqual([{ opens: "11:00", closes: "21:00" }]);
    expect(out.opening_hours.weekly.sun).toEqual([]);
    expect(out.opening_hours.exceptions).toEqual([
      { date: "2026-12-01", hours: [] },
      { date: "2026-12-05", hours: [{ opens: "10:00", closes: "22:00" }], note: "Lights switch-on" },
    ]);
  });

  it("drops rows ticked for removal", () => {
    const out = datesHoursSchema.parse({ ...base, ex_0_date: "2026-12-01", ex_0_closed: "on", ex_0_remove: "on" });
    expect(out.opening_hours.exceptions).toEqual([]);
  });

  it.each([
    [{ starts_on: "" }, "starts_on", "Enter the first day"],
    [{ ends_on: "2026-11-01" }, "ends_on", "The last day must be on or after the first day"],
    [{ mon_opens: "" }, "mon", "Enter opening and closing times, or tick Closed"],
    [{ tue_opens: "21:00", tue_closes: "11:00" }, "tue", "Closing time must be after opening time"],
    [{ ex_0_date: "2026-12-05", ex_0_opens: "10:00" }, "ex_0", "Enter opening and closing times, or tick Closed"],
    [{ ex_0_date: "2026-12-05", ex_0_closed: "on", ex_1_date: "2026-12-05", ex_1_closed: "on" }, "ex_1", "This date is already listed"],
    [{ ex_0_date: "2026-12-05", ex_0_closed: "on", ex_0_note: "x".repeat(121) }, "ex_0", "Keep the note to 120 characters"],
  ])("%j → %s", (overrides, key, message) => {
    const result = datesHoursSchema.safeParse({ ...base, ...overrides });
    expect(result.success).toBe(false);
    expect(fieldErrorsOf(result.error!)[key]).toBe(message);
  });

  it("round-trips the seeded Paisley hours", () => {
    const paisley = marketRowSchema.parse(db.markets[0]);
    const raw: Record<string, string> = { starts_on: paisley.starts_on, ends_on: paisley.ends_on };
    for (const d of weekdays) {
      const [r] = paisley.opening_hours.weekly[d];
      if (r) Object.assign(raw, { [`${d}_opens`]: r.opens, [`${d}_closes`]: r.closes });
      else raw[`${d}_closed`] = "on";
    }
    paisley.opening_hours.exceptions.forEach((e, i) => {
      raw[`ex_${i}_date`] = e.date;
      if (e.hours[0]) Object.assign(raw, { [`ex_${i}_opens`]: e.hours[0].opens, [`ex_${i}_closes`]: e.hours[0].closes });
      else raw[`ex_${i}_closed`] = "on";
      if (e.note) raw[`ex_${i}_note`] = e.note;
    });
    expect(datesHoursSchema.parse(raw).opening_hours).toEqual(paisley.opening_hours);
  });
});

describe("marketTextsSchema and faqFormSchema", () => {
  it("texts keep the database limits", () => {
    const paisley = marketRowSchema.parse(db.markets[0]);
    expect(marketTextsSchema.safeParse(paisley).success).toBe(true);
    expect(marketTextsSchema.safeParse({ ...paisley, name: " " }).success).toBe(false);
    expect(marketTextsSchema.safeParse({ ...paisley, tagline: "x".repeat(141) }).success).toBe(false);
  });

  it("an FAQ needs a question and an answer; order is a whole number; featured only when ticked", () => {
    expect(faqFormSchema.parse({ audience: "visitor", question: " Q? ", answer: "A.", sort_order: "3" })).toEqual({
      audience: "visitor",
      question: "Q?",
      answer: "A.",
      sort_order: 3,
      featured: false,
    });
    const bad = faqFormSchema.safeParse({ audience: "admin", question: "", answer: "", sort_order: "1.5" });
    expect(Object.keys(fieldErrorsOf(bad.error!)).sort()).toEqual(["answer", "audience", "question", "sort_order"]);
  });
});

describe("themeFormSchema and the contrast check", () => {
  const defaults = Object.fromEntries(palette.map((c) => [c.token, c.hex]));

  it("the default palette and both seeded market themes pass every pair", () => {
    expect(paletteProblems({})).toEqual([]);
    for (const m of db.markets) expect(paletteProblems(m.theme.palette), m.slug).toEqual([]);
  });

  it("saves only the colours that differ from the default", () => {
    expect(themeFormSchema.parse(defaults)).toEqual({});
    expect(themeFormSchema.parse({ ...defaults, "night-800": "#123A48" })).toEqual({ "night-800": "#123a48" });
    expect(themeFormSchema.parse({ ...defaults, "night-800": "#123a48", "night-800_reset": "on" })).toEqual({});
  });

  it("refuses a palette that breaks a pair the UI uses, and says which", () => {
    const result = themeFormSchema.safeParse({ ...defaults, "gold-500": "#2a2a2a" });
    expect(result.success).toBe(false);
    expect(fieldErrorsOf(result.error!).palette).toMatch(/Primary button label/);
  });

  it("rejects malformed colours", () => {
    const result = themeFormSchema.safeParse({ ...defaults, "wine-700": "red" });
    expect(fieldErrorsOf(result.error!)["wine-700"]).toBe("Use a colour like #1e2f57");
  });

  it("effectivePalette layers overrides on the defaults", () => {
    expect(effectivePalette({ "night-800": "#123a48" })["night-800"]).toBe("#123a48");
    expect(effectivePalette({})["snow-50"]).toBe("#f4f7fb");
  });
});
