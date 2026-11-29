import { expect, test } from "@playwright/test";
import { expectNoSeriousA11yViolations } from "./helpers/axe";

const market = process.env.DEFAULT_MARKET_SLUG ?? "paisley";
// From mock/db.json: Paisley has 24 plots, 14 stalls, 9 free, 1 unavailable.
const STALLS = 14;
const FREE = 9;

test.describe("market home page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`/${market}`);
  });

  test("has every section from the brief, in order", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1, name: "Paisley Christmas Markets" })).toBeVisible();
    const h2s = await page.getByRole("main").getByRole("heading", { level: 2 }).allTextContents();
    expect(h2s).toEqual([
      "About Paisley Christmas Markets",
      "The market map",
      "Opening hours",
      "Questions visitors ask",
      "Want a stall?",
    ]);
  });

  test("shows the dates and a live opening status", async ({ page }) => {
    const hero = page.locator("section", { has: page.getByRole("heading", { level: 1 }) });
    await expect(hero.getByText("28 November to 23 December 2026")).toBeVisible();
    await expect(hero.getByText(/^(Open now until \d\d:\d\d|Opens (today|tomorrow|on .+) at \d\d:\d\d|Closed for the season)$/)).toBeVisible();
  });

  test("counts stalls from the data", async ({ page }) => {
    await expect(page.getByText("Stalls this season")).toBeVisible();
    await expect(page.locator("dd", { hasText: new RegExp(`^${STALLS}$`) })).toBeVisible();
  });

  test("the map has a button for every stall and free plot, and no serious accessibility issues", async ({ page }) => {
    const map = page.getByRole("region", { name: /Market map/ });
    await expect(map.getByRole("button", { name: /^Plot [A-Z]\d+: (food|drinks|crafts|gifts),/ })).toHaveCount(STALLS);
    await expect(map.getByRole("button", { name: /^Plot [A-Z]\d+: free/ })).toHaveCount(FREE);
    await expect(map.getByRole("img", { name: /not available/ })).toHaveCount(1);
    await expectNoSeriousA11yViolations(page);
  });

  test("the keyboard opens a stall's dialog, and Escape returns focus to the hut", async ({ page }) => {
    const hut = page.getByRole("button", { name: "Plot A1: drinks, Hans’s Glühwein Hütte" });
    await hut.focus();
    await page.keyboard.press("Enter");

    const dialog = page.getByRole("dialog", { name: "Hans’s Glühwein Hütte" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText("Kinderpunsch")).toBeVisible();
    await expect(dialog.getByText("Plot A1")).toBeVisible();
    await expectNoSeriousA11yViolations(page);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(hut).toBeFocused();
  });

  test("a free plot invites traders and leads to its application", async ({ page }) => {
    await page.getByRole("button", { name: "Plot A3: free, available to traders" }).click();
    const dialog = page.getByRole("dialog", { name: "Plot A3 is free" });
    await expect(dialog.getByText("Are you a trader? Claim this spot")).toBeVisible();
    await dialog.getByRole("link", { name: "Claim plot A3" }).click();
    await expect(page).toHaveURL(new RegExp(`/${market}/apply/A3$`));
    await expect(page.getByRole("heading", { level: 1, name: "Apply for plot A3" })).toBeVisible();
  });

  test("the list view mirrors the map", async ({ page }) => {
    await page.getByRole("button", { name: "List", pressed: false }).click();
    await expect(page.getByRole("button", { name: "List", pressed: true })).toBeVisible();
    const list = page.getByRole("list", { name: "Plots" });
    await expect(list.getByRole("listitem")).toHaveCount(24);
    await expect(list.getByRole("link", { name: /^Claim plot/ })).toHaveCount(FREE);
    await expect(list.getByRole("link", { name: "Hans’s Glühwein Hütte" })).toBeVisible();
    await expect(list.getByText("Not available this season")).toHaveCount(1);
  });

  test("the FAQ preview opens like an accordion", async ({ page }) => {
    const item = page.getByText("Is it free to get in?");
    await item.click();
    await expect(page.getByText("Yes. There are no tickets")).toBeVisible();
  });

  test("'Explore the market' jumps to the map", async ({ page }) => {
    await page.getByRole("link", { name: "Explore the market" }).click();
    await expect(page).toHaveURL(/#map$/);
    await expect(page.getByRole("heading", { level: 2, name: "The market map" })).toBeInViewport();
  });

  test("animations can be paused, and the choice is remembered", async ({ page }) => {
    const toggle = page.locator("section[aria-labelledby=hero-title]").getByRole("button", { name: "Pause animations" });
    await toggle.click();
    await expect(page.locator("section[aria-labelledby=hero-title]").getByRole("button", { name: "Play animations" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "paused");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "paused");
    const santa = await page.locator(".sprite-santa").evaluate((el) => getComputedStyle(el).animationName);
    expect(santa).toBe("none");
  });
});

/** Computed fill and animation of the header garland's four bulbs, in the order they hang. */
async function garlandBulbs(page: import("@playwright/test").Page) {
  return page.locator("header .garland-bulb").evaluateAll((els) =>
    els.map((el) => {
      const cs = getComputedStyle(el);
      return { bulb: (el as SVGElement).dataset.bulb, fill: cs.fill, animation: cs.animationName, delay: cs.animationDelay };
    }),
  );
}

test("the header garland hangs in four colours and neighbouring bulbs twinkle out of step", async ({ page }) => {
  await page.goto(`/${market}`);
  const bulbs = await garlandBulbs(page);
  expect(bulbs.map((b) => b.bulb)).toEqual(["red", "gold", "green", "white"]);
  expect(bulbs.map((b) => b.animation)).toEqual(["twinkle", "twinkle", "twinkle", "twinkle"]);
  expect(bulbs.map((b) => b.delay)).toEqual(["0s", "-0.8s", "0s", "-0.8s"]);
});

test("the garland takes its colours from the market theme", async ({ page }) => {
  await page.goto("/winter-lights");
  // Winter Lights overrides wine-500 (#8a4cc4) and gold-200 (#d8f7f3); its "red" bulb is violet.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const bulbs = await garlandBulbs(page);
  expect(bulbs[0].fill).toBe("rgb(138, 76, 196)");
  expect(bulbs[1].fill).toBe("rgb(216, 247, 243)");
});

test("the hero's night scene is decorative, sits behind the content, and its lights move until paused", async ({ page }) => {
  await page.goto(`/${market}`);
  const hero = page.locator("section[aria-labelledby=hero-title]");
  const scene = hero.getByTestId("night-scene");
  await expect(scene).toHaveAttribute("aria-hidden", "true");
  await expect(scene.locator(".night-skyline")).toBeVisible();
  await expect(scene.locator(".night-moon")).toBeVisible();

  // Nothing in the scene takes a click: the buttons above it get it.
  const button = hero.getByRole("link", { name: "Plan your visit" });
  const box = (await button.boundingBox())!;
  const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest("a")?.textContent, [box.x + box.width / 2, box.y + box.height / 2]);
  expect(hit).toBe("Plan your visit");

  // The moon never covers the text: it starts below the buttons.
  const moon = (await scene.locator(".night-moon").boundingBox())!;
  const explore = (await hero.getByRole("link", { name: "Explore the market" }).boundingBox())!;
  expect(moon.y).toBeGreaterThan(explore.y + explore.height);

  const motion = () =>
    scene.evaluate((el) =>
      [".night-twinkle", ".wheel-light"].map((sel) => {
        const cs = getComputedStyle(el.querySelector(sel)!);
        return `${cs.animationName} ${cs.animationPlayState}`;
      }),
    );
  expect(await motion()).toEqual(["star-twinkle running", "wheel-chase running"]);
  await hero.getByRole("button", { name: "Pause animations" }).click();
  expect(await motion()).toEqual(["star-twinkle paused", "wheel-chase paused"]);
});

test("every 20 seconds a sleigh takes off behind the town and flies through the moon", async ({ page }) => {
  await page.goto(`/${market}`);
  const sleigh = page.locator(".night-sleigh");
  expect(await sleigh.evaluate((el) => getComputedStyle(el).animationName)).toBe("sleigh-fly");
  expect(await sleigh.evaluate((el) => getComputedStyle(el).animationDuration)).toBe("20s");
  // Freeze the flight at chosen moments of its cycle (after the 4 s wait before the first take-off)
  // and compare the sleigh's position with the moon's and the ground's.
  const at = (seconds: number) =>
    page.evaluate((t) => {
      const el = document.querySelector<HTMLElement>(".night-sleigh")!;
      const flight = el.getAnimations().find((a) => (a as CSSAnimation).animationName === "sleigh-fly")!;
      flight.pause();
      flight.currentTime = 4000 + t * 1000;
      const s = el.getBoundingClientRect();
      const m = document.querySelector(".night-moon")!.getBoundingClientRect();
      const ground = document.querySelector(".night-skyline")!.getBoundingClientRect().bottom;
      const scale = Number(getComputedStyle(el).getPropertyValue("--s"));
      return { dx: s.x + s.width / 2 - (m.x + m.width / 2), dy: s.y + s.height / 2 - (m.y + m.height / 2), bottom: s.bottom, ground, left: s.left, viewport: innerWidth, scale };
    }, seconds);
  const takeOff = await at(0);
  expect(Math.abs(takeOff.bottom - takeOff.ground)).toBeLessThanOrEqual(1); // standing on the ground, behind the houses
  const crossing = await at(1.2); // 6 % of 20 s
  // Centred on the moon to within half an art pixel: the sleigh is 13 art pixels tall and the
  // moon's box 24, so on whole art pixels their centres can differ by 0.5 (2 CSS px at ×4).
  const halfArtPixel = crossing.scale / 2;
  expect(Math.abs(crossing.dx)).toBeLessThanOrEqual(halfArtPixel);
  expect(Math.abs(crossing.dy)).toBeLessThanOrEqual(halfArtPixel);
  const gone = await at(10);
  expect(gone.left).toBeGreaterThan(gone.viewport); // waiting off-screen until the next flight
});

test("swags of string lights divide the big blocks of the home page, clear of the headings", async ({ page }) => {
  await page.goto(`/${market}`);
  const withSwag = ["#map", "#hours", "#faq", "section[aria-labelledby=traders-title]"];
  for (const sel of withSwag) {
    const section = page.locator(sel);
    const swag = section.locator(":scope > svg.garland-swag");
    await expect(swag).toHaveAttribute("aria-hidden", "true");
    const s = (await swag.boundingBox())!;
    const h2 = (await section.getByRole("heading", { level: 2 }).boundingBox())!;
    expect(s.y + s.height).toBeLessThanOrEqual(h2.y); // hangs in the padding, never over the heading
  }
  await expect(page.locator("#about svg.garland-swag")).toHaveCount(0); // the hero's snow edge is the divider there
  await expect(page.locator("main svg.garland-swag")).toHaveCount(withSwag.length);

  const bulb = page.locator("#hours .garland-bulb-b").first();
  expect(await bulb.evaluate((el) => getComputedStyle(el).animationName)).toBe("twinkle");
  await page.locator("section[aria-labelledby=hero-title]").getByRole("button", { name: "Pause animations" }).click();
  expect(await bulb.evaluate((el) => getComputedStyle(el).animationPlayState)).toBe("paused");
});

test("shaded sections carry a faint snowflake pattern, and reading surfaces stay plain", async ({ page }) => {
  await page.goto(`/${market}`);
  const layer = (id: string) =>
    page.locator(`#${id}`).evaluate((el) => {
      const cs = getComputedStyle(el, "::before");
      return { content: cs.content, mask: cs.maskImage || cs.webkitMaskImage, pointer: cs.pointerEvents };
    });
  for (const id of ["map", "faq"]) {
    const l = await layer(id);
    expect(l.mask).toContain("data:image/svg+xml");
    expect(l.pointer).toBe("none"); // clicks reach the huts and links below
  }
  for (const id of ["about", "hours"]) {
    expect((await layer(id)).content).toBe("none");
  }
  // FAQ answers sit on their own solid snow card, not on the pattern.
  const card = await page.locator("#faq details").first().evaluate((el) => {
    const cs = getComputedStyle(el);
    return { color: cs.backgroundColor, image: cs.backgroundImage };
  });
  expect(card).toEqual({ color: "rgb(244, 247, 251)", image: "none" });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("the garland stays still with every bulb lit", async ({ page }) => {
    await page.goto(`/${market}`);
    const bulbs = await garlandBulbs(page);
    expect(bulbs.map((b) => b.animation)).toEqual(["none", "none", "none", "none"]);
    // wine-500, gold-200, fir-500, snow-50: the lit colour of each bulb
    expect(bulbs.map((b) => b.fill)).toEqual(["rgb(201, 55, 74)", "rgb(255, 227, 154)", "rgb(63, 127, 93)", "rgb(244, 247, 251)"]);
  });

  test("nothing animates when the visitor asks for reduced motion", async ({ page }) => {
    await page.goto(`/${market}`);
    const names = await page.evaluate(() =>
      [".sprite-santa", ".garland-bulb-a", ".map-plot[data-category]", ".walker", ".walker-face", ".walker-strip", ".night-twinkle", ".wheel-light", "main .garland-swag .garland-bulb-a", ".night-sleigh"].map((sel) => {
        const el = document.querySelector(sel);
        return el ? getComputedStyle(el).animationName : "missing";
      }),
    );
    expect(names).toEqual(["none", "none", "none", "none", "none", "none", "none", "none", "none", "none"]);
    await expect(page.locator(".night-sleigh")).toBeHidden(); // no sleigh at all, not a parked one
  });
});

test("the second market's home page uses its own data", async ({ page }) => {
  await page.goto("/winter-lights");
  await expect(page.getByRole("heading", { level: 1, name: "Winter Lights Market" })).toBeVisible();
  await expect(page.getByRole("region", { name: /Market map/ }).getByRole("button")).toHaveCount(8);
  await expect(page.getByText("3 huts are still free.")).toBeVisible();
});
