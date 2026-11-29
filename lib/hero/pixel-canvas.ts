import type { PaletteToken } from "@/lib/theme/palette";

/**
 * A tiny pixel grid for art drawn in code (the hero's night scene). Every pixel
 * holds a palette token, never a hex value, so the SVG it becomes follows the
 * market's theme. paths() merges horizontal runs into one SVG path per colour,
 * which keeps the markup small (a few hundred runs instead of thousands of rects).
 */
export class PixelCanvas {
  private readonly px = new Map<number, PaletteToken>();

  constructor(
    readonly width: number,
    readonly height: number,
  ) {}

  set(x: number, y: number, token: PaletteToken) {
    if (!Number.isInteger(x) || !Number.isInteger(y)) throw new Error(`pixel ${x},${y} is off the grid`);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return; // clipped, like a sprite at the edge
    this.px.set(y * this.width + x, token);
  }

  get(x: number, y: number): PaletteToken | undefined {
    return this.px.get(y * this.width + x);
  }

  rect(x: number, y: number, w: number, h: number, token: PaletteToken) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, token);
  }

  /** Tokens in the order they first appear, each with one path of merged horizontal runs. */
  paths(): { token: PaletteToken; d: string }[] {
    const out = new Map<PaletteToken, string[]>();
    for (let y = 0; y < this.height; y++) {
      let x = 0;
      while (x < this.width) {
        const t = this.get(x, y);
        if (!t) {
          x++;
          continue;
        }
        let w = 1;
        while (x + w < this.width && this.get(x + w, y) === t) w++;
        if (!out.has(t)) out.set(t, []);
        out.get(t)!.push(`M${x} ${y}h${w}v1h-${w}z`);
        x += w;
      }
    }
    return [...out].map(([token, d]) => ({ token, d: d.join("") }));
  }

  /** Height of the tallest drawn pixel in columns [x0, x1), counted up from the bottom row. */
  heightIn(x0: number, x1: number): number {
    for (let y = 0; y < this.height; y++) {
      for (let x = Math.max(0, x0); x < Math.min(this.width, x1); x++) {
        if (this.get(x, y)) return this.height - y;
      }
    }
    return 0;
  }

  tokens(): Set<PaletteToken> {
    return new Set(this.px.values());
  }
}
