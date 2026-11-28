// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { MarketEvent } from "@/lib/data/types";
import { eventsByDay } from "@/lib/markets/events";

const ev = (id: string, startsAt: string, endsAt: string): MarketEvent => ({
  id,
  title: id,
  description: "",
  startsAt,
  endsAt,
  locationNote: "",
});

describe("eventsByDay", () => {
  it("groups by day in time order, with local time ranges", () => {
    const days = eventsByDay(
      [
        ev("carols", "2026-12-12T18:00:00Z", "2026-12-12T19:00:00Z"),
        ev("santa", "2026-12-06T13:00:00Z", "2026-12-06T16:00:00Z"),
        ev("lights", "2026-12-05T17:00:00Z", "2026-12-05T18:00:00Z"),
        ev("workshop", "2026-12-12T14:00:00Z", "2026-12-12T16:00:00Z"),
      ],
      "Europe/London",
    );
    expect(days.map((d) => [d.date, d.label, d.events.map((e) => `${e.id} ${e.time}`)])).toEqual([
      ["2026-12-05", "Saturday 5 December", ["lights 17:00–18:00"]],
      ["2026-12-06", "Sunday 6 December", ["santa 13:00–16:00"]],
      ["2026-12-12", "Saturday 12 December", ["workshop 14:00–16:00", "carols 18:00–19:00"]],
    ]);
  });

  it("uses the market's time zone, not UTC: a late UTC start can be the next local day", () => {
    const [day] = eventsByDay([ev("late", "2026-12-05T23:30:00Z", "2026-12-06T00:30:00Z")], "Europe/Berlin");
    expect(day.date).toBe("2026-12-06");
    expect(day.events[0].time).toBe("00:30–01:30");
  });

  it("handles summer time: 17:00 UTC in July is 18:00 in London", () => {
    const [day] = eventsByDay([ev("summer", "2026-07-01T17:00:00Z", "2026-07-01T18:00:00Z")], "Europe/London");
    expect(day.events[0].time).toBe("18:00–19:00");
  });

  it("no events, no days", () => {
    expect(eventsByDay([], "Europe/London")).toEqual([]);
  });
});
