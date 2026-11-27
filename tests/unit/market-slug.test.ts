import { describe, expect, it } from "vitest";
import { isValidMarketSlug, parseDefaultMarketSlug, RESERVED_SLUGS } from "@/lib/markets/slug";

describe("isValidMarketSlug", () => {
  it.each(["paisley", "winter-lights", "market-2026", "ab"])("accepts %s", (slug) => {
    expect(isValidMarketSlug(slug)).toBe(true);
  });

  it.each([
    ["uppercase", "Paisley"],
    ["spaces", "winter lights"],
    ["double hyphen", "winter--lights"],
    ["leading hyphen", "-paisley"],
    ["trailing hyphen", "paisley-"],
    ["too short", "a"],
    ["too long", "a".repeat(41)],
    ["empty", ""],
  ])("rejects %s", (_reason, slug) => {
    expect(isValidMarketSlug(slug)).toBe(false);
  });

  it("accepts the maximum length of 40", () => {
    expect(isValidMarketSlug("a".repeat(40))).toBe(true);
  });

  it.each(RESERVED_SLUGS)("rejects the reserved path %s", (slug) => {
    expect(isValidMarketSlug(slug)).toBe(false);
  });
});

describe("parseDefaultMarketSlug", () => {
  it("returns a valid slug", () => {
    expect(parseDefaultMarketSlug("winter-lights")).toBe("winter-lights");
  });

  it("explains how to fix a missing value", () => {
    expect(() => parseDefaultMarketSlug(undefined)).toThrow(/DEFAULT_MARKET_SLUG is not set/);
    expect(() => parseDefaultMarketSlug("")).toThrow(/DEFAULT_MARKET_SLUG is not set/);
  });

  it("rejects a reserved or malformed value", () => {
    expect(() => parseDefaultMarketSlug("admin")).toThrow(/reserved/);
    expect(() => parseDefaultMarketSlug("Winter Lights")).toThrow(/not a valid market slug/);
  });
});
