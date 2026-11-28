import { describe, expect, it } from "vitest";
import { isActivePath, marketNav, marketPaths } from "@/lib/site";

describe("isActivePath", () => {
  it("matches the root link only on the root", () => {
    expect(isActivePath("/", "/")).toBe(true);
    expect(isActivePath("/admin", "/")).toBe(false);
  });

  it("matches a section and its sub-pages", () => {
    expect(isActivePath("/paisley/stalls", "/paisley/stalls")).toBe(true);
    expect(isActivePath("/paisley/stalls/hans-gluehwein", "/paisley/stalls")).toBe(true);
  });

  it("does not match a different page that shares a prefix", () => {
    expect(isActivePath("/administrator", "/admin")).toBe(false);
  });
});

describe("marketPaths", () => {
  it("puts every public page under the market slug", () => {
    const p = marketPaths("winter-lights");
    expect(p.home).toBe("/winter-lights");
    expect(p.visit).toBe("/winter-lights/visit");
    expect(p.stall("hot-chestnuts")).toBe("/winter-lights/stalls/hot-chestnuts");
  });

  it("encodes plot codes in the apply URL", () => {
    expect(marketPaths("paisley").apply("A7")).toBe("/paisley/apply/A7");
    expect(marketPaths("paisley").apply("A 7/B")).toBe("/paisley/apply/A%207%2FB");
  });
});

describe("marketNav", () => {
  it("links to the same market's pages and the trader page", () => {
    // (the sign-in link moved into the header's AccountNav, which knows who is signed in)
    const { nav, cta } = marketNav("winter-lights");
    expect(nav.map((i) => i.href)).toEqual([
      "/winter-lights/visit",
      "/winter-lights/stalls",
      "/winter-lights/events",
      "/winter-lights/faq",
    ]);
    expect(cta).toEqual({ href: "/winter-lights/traders", label: "For traders" });
  });
});
