// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { OpeningHours } from "@/lib/data/schemas";
import { groupWeeklyHours, hoursOn, localParts, openStatus } from "@/lib/markets/hours";

const noon = (opens: string, closes: string) => [{ opens, closes }];
const weekly: OpeningHours["weekly"] = {
  mon: noon("12:00", "20:00"),
  tue: noon("12:00", "20:00"),
  wed: noon("12:00", "20:00"),
  thu: noon("12:00", "21:00"),
  fri: noon("11:00", "21:00"),
  sat: noon("10:00", "21:00"),
  sun: [],
};
const market = {
  startsOn: "2026-11-28", // a Saturday
  endsOn: "2026-12-23",
  timezone: "Europe/London",
  openingHours: {
    weekly,
    exceptions: [
      { date: "2026-12-01", hours: [], note: "Closed for maintenance" },
      { date: "2026-12-05", hours: noon("10:00", "22:00"), note: "Late opening" },
    ],
  } satisfies OpeningHours,
};
// December in London is UTC+0, so these UTC times are also local times.
const at = (iso: string) => new Date(`${iso}Z`);

describe("groupWeeklyHours", () => {
  it("groups neighbouring days with the same hours and marks closed days", () => {
    expect(groupWeeklyHours(weekly)).toEqual([
      { days: "Mon–Wed", hours: "12:00–20:00" },
      { days: "Thu", hours: "12:00–21:00" },
      { days: "Fri", hours: "11:00–21:00" },
      { days: "Sat", hours: "10:00–21:00" },
      { days: "Sun", hours: "Closed" },
    ]);
  });

  it("lists two sessions on one day", () => {
    const split = { ...weekly, sun: [{ opens: "11:00", closes: "13:00" }, { opens: "15:00", closes: "18:00" }] };
    expect(groupWeeklyHours(split).at(-1)).toEqual({ days: "Sun", hours: "11:00–13:00, 15:00–18:00" });
  });
});

describe("localParts", () => {
  it("uses the market's timezone, including British Summer Time", () => {
    expect(localParts(new Date("2026-07-01T11:30:00Z"), "Europe/London")).toMatchObject({ time: "12:30", weekday: "wed" });
    expect(localParts(new Date("2026-12-01T23:30:00Z"), "Europe/London")).toMatchObject({ date: "2026-12-01", time: "23:30" });
  });
});

describe("hoursOn", () => {
  it("lets an exception win over the weekly timetable", () => {
    expect(hoursOn(market.openingHours, "2026-12-01")).toEqual({ ranges: [], note: "Closed for maintenance" });
    expect(hoursOn(market.openingHours, "2026-12-02").ranges).toEqual(noon("12:00", "20:00"));
  });
});

describe("openStatus", () => {
  it("is open during the day's hours", () => {
    expect(openStatus(market, at("2026-12-02T15:00:00"))).toEqual({ state: "open", label: "Open now until 20:00", closes: "20:00" });
  });

  it("uses an exception's longer hours", () => {
    expect(openStatus(market, at("2026-12-05T21:30:00")).label).toBe("Open now until 22:00");
  });

  it("counts closing time as closed", () => {
    expect(openStatus(market, at("2026-12-02T20:00:00")).label).toBe("Opens tomorrow at 12:00");
  });

  it("says when it opens later today", () => {
    expect(openStatus(market, at("2026-12-02T09:00:00")).label).toBe("Opens today at 12:00");
  });

  it("skips a closed Sunday and a closed exception day", () => {
    // Saturday night → Sunday closed → Monday
    expect(openStatus(market, at("2026-12-05T23:00:00")).label).toBe("Opens on Monday at 12:00");
    // Monday 30 Nov evening → Tuesday 1 Dec closed → Wednesday
    expect(openStatus(market, at("2026-11-30T21:00:00")).label).toBe("Opens on Wednesday at 12:00");
  });

  it("before the season, gives the opening date", () => {
    expect(openStatus(market, at("2026-11-10T12:00:00")).label).toBe("Opens on 28 November at 10:00");
  });

  it("after the season, says so", () => {
    expect(openStatus(market, at("2026-12-24T12:00:00"))).toEqual({ state: "closed", label: "Closed for the season" });
  });

  it("after the last opening of the last day, says so", () => {
    expect(openStatus(market, at("2026-12-23T22:00:00")).label).toBe("Closed for the season");
  });
});
