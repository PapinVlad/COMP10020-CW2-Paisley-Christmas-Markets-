import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NightScene } from "@/components/hero/night-scene";
import {
  ARCH_HALF,
  CX,
  HOUSE_TILE_H,
  MOON_SIZE,
  SANTA_BELT,
  SKYLINE_H,
  SKYLINE_W,
  STARS,
  WHEEL,
  houseTile,
  moon,
  skyline,
  wheelCabins,
} from "@/lib/hero/night-scene";
import { PixelCanvas } from "@/lib/hero/pixel-canvas";
import { SLEIGH_H, SLEIGH_W, sleighFrame } from "@/lib/hero/sleigh";
import { palette } from "@/lib/theme/palette";

const tokens = new Set<string>(palette.map((c) => c.token));

describe("PixelCanvas", () => {
  it("merges horizontal runs into one path per colour, in first-seen order", () => {
    const c = new PixelCanvas(4, 2);
    c.rect(0, 0, 3, 1, "night-950");
    c.set(3, 0, "gold-500");
    c.set(1, 1, "night-950");
    expect(c.paths()).toEqual([
      { token: "night-950", d: "M0 0h3v1h-3zM1 1h1v1h-1z" },
      { token: "gold-500", d: "M3 0h1v1h-1z" },
    ]);
  });

  it("clips pixels outside the grid and refuses fractional ones", () => {
    const c = new PixelCanvas(2, 2);
    c.set(-1, 0, "snow-50");
    c.set(2, 1, "snow-50");
    expect(c.paths()).toEqual([]);
    expect(() => c.set(0.5, 0, "snow-50")).toThrow(/off the grid/);
  });

  it("measures the tallest pixel in a column range from the bottom", () => {
    const c = new PixelCanvas(4, 10);
    c.set(2, 6, "night-950");
    expect(c.heightIn(0, 4)).toBe(4);
    expect(c.heightIn(0, 2)).toBe(0);
  });
});

describe("night scene art", () => {
  const all = { houseTile: houseTile(), skyline: skyline(), moon: moon() };

  it.each(Object.entries(all))("%s paints with palette tokens only, so a market theme recolours it", (_name, canvas) => {
    for (const t of canvas.tokens()) expect(tokens.has(t)).toBe(true);
  });

  it("is the same on every render (no randomness between server and browser)", () => {
    expect(skyline().paths()).toEqual(all.skyline.paths());
    expect(houseTile().paths()).toEqual(all.houseTile.paths());
  });

  it("keeps the house row that runs behind the arch below Santa's belt", () => {
    expect(all.houseTile.heightIn(0, all.houseTile.width)).toBeLessThanOrEqual(HOUSE_TILE_H);
    expect(all.houseTile.heightIn(0, all.houseTile.width)).toBeLessThan(SANTA_BELT);
  });

  it("puts every landmark outside the arch, so only the low house row shows through it", () => {
    expect(all.skyline.heightIn(CX - ARCH_HALF, CX + ARCH_HALF)).toBe(0);
    // and there is something on both sides
    expect(all.skyline.heightIn(0, CX - ARCH_HALF)).toBeGreaterThan(HOUSE_TILE_H);
    expect(all.skyline.heightIn(CX + ARCH_HALF, SKYLINE_W)).toBeGreaterThan(HOUSE_TILE_H);
  });

  it("hangs eight cabin lights on the wheel's rim, inside the strip", () => {
    const cabins = wheelCabins();
    expect(cabins).toHaveLength(WHEEL.cabins);
    for (const { x, y } of cabins) {
      // the 2 × 2 light's centre is on the rim
      expect(Math.abs(Math.hypot(x + 1 - WHEEL.cx, y + 0.5 - WHEEL.cy) - WHEEL.r)).toBeLessThan(1.5);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + 2).toBeLessThanOrEqual(SKYLINE_W);
      expect(y + 2).toBeLessThanOrEqual(SKYLINE_H);
    }
  });

  it("draws a round moon that fits its box", () => {
    expect(all.moon.width).toBe(MOON_SIZE);
    expect(all.moon.get(MOON_SIZE / 2, MOON_SIZE / 2)).toBe("snow-50");
    expect(all.moon.get(0, 0)).toBeUndefined();
  });

  it("keeps stars at the sides of the sky, clear of the centred text", () => {
    for (const s of STARS) expect(s.left <= 14 || s.left >= 86).toBe(true);
    const twinkles = STARS.filter((s) => s.twinkle !== undefined).map((s) => s.twinkle);
    expect(twinkles.length).toBeLessThanOrEqual(6);
    expect(new Set(twinkles).size).toBe(twinkles.length); // each on its own beat
  });
});

describe("sleigh", () => {
  const a = sleighFrame("stretched");
  const b = sleighFrame("tucked");

  it("is a night-950 silhouette in a 46 × 13 box", () => {
    expect([a.width, a.height]).toEqual([SLEIGH_W, SLEIGH_H]);
    expect([...a.tokens()]).toEqual(["night-950"]);
    expect([...b.tokens()]).toEqual(["night-950"]);
  });

  it("changes only the reindeer's legs between its two frames", () => {
    const rows = (c: PixelCanvas) =>
      Array.from({ length: c.height }, (_, y) => Array.from({ length: c.width }, (_, x) => (c.get(x, y) ? "#" : ".")).join(""));
    const ra = rows(a);
    const rb = rows(b);
    const changed = ra.map((r, y) => (r === rb[y] ? null : y)).filter((y) => y !== null);
    expect(changed.length).toBeGreaterThan(0);
    for (const y of changed) expect(y).toBeGreaterThanOrEqual(10); // legs are the bottom three rows
  });

  it("is one connected team: reins join the sleigh to both reindeer", () => {
    for (const x of [12, 13, 14, 15, 26, 27, 28, 29, 30, 31]) expect(a.get(x, 6)).toBe("night-950");
  });
});

describe("<NightScene>", () => {
  it("is decorative: hidden from assistive technology and from the pointer", () => {
    const { getByTestId } = render(<NightScene />);
    const layer = getByTestId("night-scene");
    expect(layer.getAttribute("aria-hidden")).toBe("true");
    expect(layer.className).toContain("pointer-events-none");
  });

  it("renders the moving parts the CSS animates, and paints only with theme tokens", () => {
    const { container } = render(<NightScene />);
    expect(container.querySelectorAll(".wheel-light")).toHaveLength(WHEEL.cabins);
    expect(container.querySelectorAll(".night-sleigh .sleigh-frame-a, .night-sleigh .sleigh-frame-b")).toHaveLength(2);
    // the sleigh comes before the town in the DOM, so the houses hide it at take-off
    const order = [...container.querySelectorAll("svg")].map((s) => s.getAttribute("class"));
    expect(order.indexOf("night-sleigh")).toBeLessThan(order.indexOf("night-skyline"));
    expect(container.querySelectorAll(".night-twinkle")).toHaveLength(STARS.filter((s) => s.twinkle !== undefined).length);
    const fills = [...container.querySelectorAll<SVGElement>("path, rect")].map((el) => el.style.fill).filter(Boolean);
    expect(fills.length).toBeGreaterThan(0);
    for (const f of fills) expect(f).toMatch(/^var\(--[a-z]+-\d+\)$/);
  });
});
