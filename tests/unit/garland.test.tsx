import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GARLAND_BULBS, Garland, SWAG_SAG, SWAG_SPAN, swagWireY } from "@/components/garland";
import { relativeLuminance } from "@/lib/theme/contrast";
import { hexOf, palette, type PaletteToken } from "@/lib/theme/palette";

const tokens = new Set<string>(palette.map((c) => c.token));

describe("garland bulbs", () => {
  it("hang in the order red, gold, green, white", () => {
    expect(GARLAND_BULBS.map((b) => b.name)).toEqual(["red", "gold", "green", "white"]);
  });

  it.each(GARLAND_BULBS.map((b) => [b.name, b] as const))("%s uses palette tokens, so a market theme recolours it", (_name, bulb) => {
    expect(tokens.has(bulb.on)).toBe(true);
    expect(tokens.has(bulb.off)).toBe(true);
  });

  it.each(GARLAND_BULBS.map((b) => [b.name, b] as const))("%s is lighter lit than dim", (_name, bulb) => {
    expect(relativeLuminance(hexOf(bulb.on as PaletteToken))).toBeGreaterThan(relativeLuminance(hexOf(bulb.off as PaletteToken)));
  });
});

describe("<Garland>", () => {
  it("is decorative: hidden from assistive technology and not focusable", () => {
    const { container } = render(<Garland id="test-garland" />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.getAttribute("focusable")).toBe("false");
  });

  it("draws one bulb per colour, neighbours out of step, each with its own lit/dim tokens", () => {
    const { container } = render(<Garland id="test-garland" />);
    const bulbs = [...container.querySelectorAll<SVGRectElement>(".garland-bulb")];
    expect(bulbs.map((b) => b.dataset.bulb)).toEqual(["red", "gold", "green", "white"]);
    expect(bulbs.map((b) => (b.classList.contains("garland-bulb-a") ? "a" : "b"))).toEqual(["a", "b", "a", "b"]);
    bulbs.forEach((b, i) => {
      expect(b.style.getPropertyValue("--bulb-on")).toBe(`var(--${GARLAND_BULBS[i].on})`);
      expect(b.style.getPropertyValue("--bulb-off")).toBe(`var(--${GARLAND_BULBS[i].off})`);
    });
  });

  it("tiles with the pattern id it was given, so two garlands on a page do not clash", () => {
    const { container } = render(<Garland id="garland-two" />);
    expect(container.querySelector("pattern")!.id).toBe("garland-two");
    expect(container.querySelector("svg > rect")!.getAttribute("fill")).toBe("url(#garland-two)");
  });
});

describe("swag garland (section dividers)", () => {
  it("hangs from hooks at both ends of a span and sags deepest in the middle", () => {
    expect(swagWireY(0)).toBe(0);
    expect(swagWireY(SWAG_SPAN)).toBe(0);
    expect(swagWireY(SWAG_SPAN / 2)).toBe(SWAG_SAG);
    for (let x = 0; x <= SWAG_SPAN; x++) expect(swagWireY(x)).toBe(swagWireY(SWAG_SPAN - x)); // symmetric
    for (let x = 0; x < SWAG_SPAN / 2; x++) expect(swagWireY(x + 1) - swagWireY(x)).toBeLessThanOrEqual(1); // no gaps in the wire
  });

  it("is decorative and draws the same four bulbs, out of step, without the header's glow class", () => {
    const { container } = render(<Garland id="swag" variant="swag" />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    expect(svg.classList.contains("garland-swag")).toBe(true);
    expect(svg.classList.contains("garland")).toBe(false);
    const bulbs = [...container.querySelectorAll<SVGRectElement>(".garland-bulb")];
    expect(bulbs.map((b) => b.dataset.bulb)).toEqual(["red", "gold", "green", "white"]);
    expect(bulbs.map((b) => (b.classList.contains("garland-bulb-a") ? "a" : "b"))).toEqual(["a", "b", "a", "b"]);
    expect(container.querySelector("pattern")!.getAttribute("width")).toBe(String(SWAG_SPAN * 3));
  });

  it("hangs each bulb under the wire, lower towards the middle of the span", () => {
    const { container } = render(<Garland id="swag" variant="swag" />);
    const tops = [...container.querySelectorAll<SVGRectElement>(".garland-bulb")].map((b) => Number(b.getAttribute("y")) / 3);
    const lefts = [...container.querySelectorAll<SVGRectElement>(".garland-bulb")].map((b) => Number(b.getAttribute("x")) / 3);
    lefts.forEach((x, i) => expect(tops[i]).toBe(swagWireY(x + 2) + 2));
    expect(tops[1]).toBeGreaterThan(tops[0]);
    expect(tops[2]).toBeGreaterThan(tops[3]);
  });

  it("leaves the header garland as it was: bulbs every 8 art pixels on a taut wire", () => {
    const { container } = render(<Garland id="straight" />);
    const lefts = [...container.querySelectorAll<SVGRectElement>(".garland-bulb")].map((b) => Number(b.getAttribute("x")) / 3);
    expect(lefts).toEqual([2, 10, 18, 26]);
    expect(container.querySelector("svg")!.style.height).toBe("24px");
  });
});
