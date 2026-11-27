import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { sprites } from "@/lib/sprites";

/** Width and height from a PNG's IHDR chunk (bytes 16-23). */
function pngSize(path: string) {
  const buf = readFileSync(path);
  expect(buf.subarray(1, 4).toString("ascii")).toBe("PNG");
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

describe("sprite sheets", () => {
  it.each(Object.entries(sprites))("%s matches its declared frame grid", (_name, sheet) => {
    const { width, height } = pngSize(join(process.cwd(), "public", sheet.src));
    expect(width).toBe(sheet.frameWidth * sheet.frames);
    expect(height).toBe(sheet.frameHeight);
  });

  it("keeps every tile on the 16 px grid", () => {
    for (const sheet of Object.values(sprites)) {
      expect(sheet.frameWidth % 16).toBe(0);
    }
  });
});
