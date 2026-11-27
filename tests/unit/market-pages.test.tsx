import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import db from "@/mock/db.json";
import { withNums } from "@/components/ui/num";
import { marketRowSchema, traderInfoSchema } from "@/lib/data/schemas";
import { toMarket, type Faq } from "@/lib/data/types";
import { faqsByAudience } from "@/lib/markets/faqs";
import { formatDay, formatRanges } from "@/lib/markets/format";
import { mapSearchUrl } from "@/lib/markets/location";

describe("formatDay and formatRanges", () => {
  it("names the weekday and month, as on a poster", () => {
    expect(formatDay("2026-12-01")).toBe("Tuesday 1 December");
    expect(formatDay("2026-12-23")).toBe("Wednesday 23 December");
    expect(formatDay("2027-01-03")).toBe("Sunday 3 January");
  });

  it("joins a day's ranges, and says Closed when there are none", () => {
    expect(formatRanges([{ opens: "12:00", closes: "20:00" }])).toBe("12:00–20:00");
    expect(formatRanges([{ opens: "10:00", closes: "13:00" }, { opens: "14:00", closes: "18:00" }])).toBe("10:00–13:00, 14:00–18:00");
    expect(formatRanges([])).toBe("Closed");
  });
});

describe("mapSearchUrl", () => {
  it("builds an OpenStreetMap search for the address, safely encoded", () => {
    expect(mapSearchUrl("County Square, Paisley PA1 1BN")).toBe(
      "https://www.openstreetmap.org/search?query=County%20Square%2C%20Paisley%20PA1%201BN",
    );
    expect(mapSearchUrl("  A & B  Street\n")).toBe("https://www.openstreetmap.org/search?query=A%20%26%20B%20Street");
  });
});

describe("faqsByAudience", () => {
  const faq = (id: string, audience: Faq["audience"], sortOrder: number): Faq => ({
    id, audience, sortOrder, question: id, answer: "", featured: false,
  });

  it("puts visitors first, then traders, each in sort order", () => {
    const groups = faqsByAudience([faq("t2", "trader", 2), faq("v2", "visitor", 2), faq("t1", "trader", 1), faq("v1", "visitor", 1)]);
    expect(groups.map((g) => [g.title, g.faqs.map((f) => f.id)])).toEqual([
      ["For visitors", ["v1", "v2"]],
      ["For traders", ["t1", "t2"]],
    ]);
  });

  it("leaves out an audience with no questions", () => {
    expect(faqsByAudience([faq("v1", "visitor", 1)]).map((g) => g.audience)).toEqual(["visitor"]);
    expect(faqsByAudience([])).toEqual([]);
  });
});

describe("trader_info", () => {
  const paisley = db.markets.find((m) => m.slug === "paisley")!;

  it("maps to the domain shape for every mock market", () => {
    for (const row of db.markets) {
      const info = toMarket(marketRowSchema.parse(row)).traderInfo;
      expect(info.plotTypes.length, row.slug).toBeGreaterThan(0);
      expect(info.rules.length, row.slug).toBeGreaterThan(0);
    }
    const info = toMarket(marketRowSchema.parse(paisley)).traderInfo;
    expect(info.plotTypes[0]).toEqual({
      name: "Standard hut",
      size: "3 × 2 m",
      fee: "£1,450 for the season",
      includes: ["Lockable timber hut with a counter", "Lighting and one power socket", "Listing on the market map and website"],
    });
  });

  it("rejects a plot type without a fee, an empty rule and too many plot types", () => {
    const base = paisley.trader_info;
    const type = base.plot_types[0];
    expect(traderInfoSchema.safeParse({ ...base, plot_types: [{ ...type, fee: " " }] }).success).toBe(false);
    expect(traderInfoSchema.safeParse({ ...base, rules: [""] }).success).toBe(false);
    expect(traderInfoSchema.safeParse({ ...base, plot_types: Array(5).fill(type) }).success).toBe(false);
  });

  it("is required on a market row", () => {
    const { trader_info: _omit, ...rest } = paisley;
    void _omit;
    expect(marketRowSchema.safeParse(rest).success).toBe(false);
  });
});

describe("withNums", () => {
  const bold = (text: string) => {
    const { container } = render(<p>{withNums(text)}</p>);
    return [...container.querySelectorAll(".font-sans")].map((n) => n.textContent);
  };

  it("sets times, plot codes and counts in the body face, and leaves words alone", () => {
    expect(bold("Opens tomorrow at 10:00")).toEqual(["10:00"]);
    expect(bold("Open now until 21:00")).toEqual(["21:00"]);
    expect(bold("Claim plot B2 or C1")).toEqual(["B2", "C1"]);
    expect(bold("5 stalls")).toEqual(["5"]);
    expect(bold("Closed for the season")).toEqual([]);
  });

  it("keeps the full sentence", () => {
    const { container } = render(<p>{withNums("Opens on Saturday 5 December at 10:00")}</p>);
    expect(container.textContent).toBe("Opens on Saturday 5 December at 10:00");
  });
});
