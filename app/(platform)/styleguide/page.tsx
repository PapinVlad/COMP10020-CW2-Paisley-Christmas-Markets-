import type { Metadata } from "next";
import type { ReactNode } from "react";
import { FreePlotCard, StallCard } from "@/components/stall-card";
import { Button, ButtonLink } from "@/components/ui/button";
import { PixelHut } from "@/components/ui/pixel-hut";
import { TextField } from "@/components/ui/text-field";
import { getDefaultMarketSlug } from "@/lib/markets/slug";
import { getMarketBySlug } from "@/lib/data";
import { formatDateRange } from "@/lib/markets/format";
import { marketPaths } from "@/lib/site";
import { stallCategories, categoryStyle } from "@/lib/theme/categories";
import { contrastRatio } from "@/lib/theme/contrast";
import { contrastPairs, hexOf, palette } from "@/lib/theme/palette";

// Internal page for reviewing the design system. Not linked anywhere, not indexed.
export const metadata: Metadata = {
  title: "Styleguide",
  robots: { index: false, follow: false },
};

const families = [
  { name: "Night", tokens: ["night-950", "night-800", "night-600"] },
  { name: "Snow", tokens: ["snow-50", "snow-200", "frost-400"] },
  { name: "Timber", tokens: ["wood-900", "wood-700", "wood-500", "wood-300"] },
  { name: "Lights", tokens: ["gold-500", "gold-200"] },
  { name: "Glühwein and fir", tokens: ["wine-700", "wine-500", "fir-800", "fir-500"] },
];

const references = [
  {
    market: "Christkindlesmarkt, Nuremberg",
    takes: "Red-and-white striped cloth roofs over wooden stalls: the canopy stripes on every hut and stall card.",
  },
  {
    market: "Striezelmarkt, Dresden",
    takes: "Erzgebirge folk art (Schwibbogen candle arches, the wooden Christmas pyramid): the arch that will frame the hero and the wood-and-candlelight palette.",
  },
  {
    market: "Weihnachtsmarkt am Kölner Dom, Cologne",
    takes: "A roof of string lights strung through a giant tree over the huts: the gold light garland on the night sky.",
  },
  {
    market: "Reiterlesmarkt, Rothenburg ob der Tauber",
    takes: "Half-timbered houses round a snowy square: dark timber beams on snow, which structure the page sections.",
  },
];

export default async function StyleguidePage() {
  const market = getDefaultMarketSlug();
  const paths = marketPaths(market);
  // Sample text comes from the default market's data, so nothing market-specific is hard-coded.
  const sample = await getMarketBySlug(market);
  if (!sample) throw new Error(`Default market "${market}" is missing from the data source`);
  const marketName = sample.name;

  return (
    <div className="flex flex-col gap-16">
      <header className="flex flex-col gap-4">
        <h1 className="font-display text-5xl leading-none sm:text-7xl">Styleguide</h1>
        <p className="max-w-prose text-lg">
          The market at night, seen from a snowy square. Pages are fresh snow, so they read well when
          visitors plan their trip at home. Night sky and string lights are kept for the moments that
          should feel like arriving at the market: the hero and the map. Everything is drawn on a
          4-pixel grid: frames with notched corners, wooden-sign buttons, striped canopies.
        </p>
        <p className="text-base text-wood-700">Internal page. Sample content; all traders are fictional.</p>
      </header>

      <Section title="References">
        <ul className="grid gap-6 sm:grid-cols-2">
          {references.map((ref) => (
            <li key={ref.market} className="flex flex-col gap-1">
              <h3 className="font-pixel text-xl">{ref.market}</h3>
              <p className="max-w-prose">{ref.takes}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Palette" intro="16 colours. Components use the token names, so each market can bring its own palette.">
        <div className="flex flex-col gap-8">
          {families.map((family) => (
            <div key={family.name}>
              <h3 className="mb-3 font-pixel text-xl">{family.name}</h3>
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {family.tokens.map((token) => {
                  const colour = palette.find((c) => c.token === token)!;
                  return (
                    <li key={token} className="flex flex-col gap-2">
                      <span
                        aria-hidden="true"
                        className="px-frame m-1 block h-16"
                        style={{ background: `var(--${token})` }}
                      />
                      <span className="font-pixel text-base">{colour.name}</span>
                      <span className="text-sm text-wood-700">
                        <code>{token}</code> · <code>{colour.hex}</code>
                      </span>
                      <span className="text-sm">{colour.role}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Contrast" intro="Every colour pair the interface uses, checked against WCAG 2.2 AA. The same list runs as a unit test.">
        {/* Scrolls sideways on phones, so keyboard users must be able to focus it. */}
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Contrast ratios">
          <table className="w-full min-w-xl border-collapse text-left text-base">
            <thead>
              <tr className="border-b-4 border-night-950 font-pixel">
                <th scope="col" className="py-2 pr-4">Sample</th>
                <th scope="col" className="py-2 pr-4">Use</th>
                <th scope="col" className="py-2 pr-4 text-right">Ratio</th>
                <th scope="col" className="py-2">Needs</th>
              </tr>
            </thead>
            <tbody>
              {contrastPairs.map((pair) => {
                const ratio = contrastRatio(hexOf(pair.fg), hexOf(pair.bg));
                return (
                  <tr key={pair.use} className="border-b-2 border-snow-200">
                    <td className="py-2 pr-4">
                      <span
                        className="inline-block px-2 font-pixel"
                        style={{ color: `var(--${pair.fg})`, background: `var(--${pair.bg})` }}
                      >
                        Aa
                      </span>
                    </td>
                    <td className="py-2 pr-4">{pair.use}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{ratio.toFixed(2)} : 1</td>
                    <td className="py-2 tabular-nums">{pair.min} : 1</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Typography" intro="Three faces, each with one job.">
        <div className="flex flex-col gap-8">
          <Specimen name="Display · Jacquard 24" note="Pixel blackletter, like the painted signs over German stalls. Market name and hero only, at 48 or 72 px (multiples of its 24 px grid).">
            <p className="font-display text-5xl leading-none sm:text-7xl">{marketName}</p>
          </Specimen>
          <Specimen name="Headings and labels · Pixelify Sans" note="Section headings 32 px, card headings 24 px, labels and buttons 16 to 18 px.">
            <p className="font-pixel text-3xl">Plan your visit</p>
            <p className="font-pixel text-2xl">Hans’s Glühwein Hütte</p>
            <p className="font-pixel text-base">Opening hours</p>
          </Specimen>
          <Specimen name="Body · Atkinson Hyperlegible" note="Designed for legibility. Body 18 px, small 16 px, lines up to 70 characters.">
            <p className="max-w-prose text-lg">
              The market opens on Friday 4 December at noon. Find mulled wine by the town hall, wood
              carvers along the river path, and Santa’s hut at the top of the square every Saturday.
            </p>
            <p className="max-w-prose text-base text-wood-700">
              Small text: step-free routes and accessible toilets are marked on the map.
            </p>
          </Specimen>
        </div>
      </Section>

      <Section title="Buttons" intro="Wooden signs with a light top edge and a shaded bottom edge. Pressed, they sink. Keyboard focus shows a midnight outline on snow and a gold one on night.">
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-4">
            <Button>Explore the market</Button>
            <Button variant="plank">Plan your visit</Button>
            <Button variant="danger">Delete my account</Button>
            <Button disabled>Claim plot (taken)</Button>
            <ButtonLink href={paths.traders} variant="plank">
              For traders
            </ButtonLink>
          </div>
          <div className="on-night flex flex-wrap items-center gap-4 bg-night-800 p-6">
            <Button>Explore the market</Button>
            <Button variant="plank">Plan your visit</Button>
            <a href={paths.visit} className="text-snow-50 underline">
              Opening hours
            </a>
          </div>
        </div>
      </Section>

      <Section title="Stall cards" intro="One card per plot: an occupied stall, or a free plot inviting traders. The category is always written, never shown by colour alone.">
        <div className="grid items-start gap-8 md:grid-cols-2 xl:grid-cols-3">
          <StallCard
            name="Hans’s Glühwein Hütte"
            plotCode="A7"
            category="drinks"
            description="Mulled wine to an old Franconian recipe, served in the market’s own mugs."
            products={["Glühwein", "Kinderpunsch", "Feuerzangenbowle"]}
            href={paths.stall("hans-gluehwein")}
          />
          <StallCard
            name="Morag’s Turned Wood"
            plotCode="C2"
            category="crafts"
            description="Hand-turned bowls, spinning tops and tree ornaments made from Scottish beech."
            products={["Bowls", "Spinning tops", "Ornaments"]}
            href={paths.stall("morags-turned-wood")}
          />
          <FreePlotCard plotCode="B3" href={paths.apply("B3")} />
        </div>
        <div className="mt-8 flex flex-wrap items-end gap-6">
          {stallCategories.map((category) => (
            <figure key={category} className="flex flex-col items-center gap-2">
              <PixelHut roof={categoryStyle[category].roof} scale={3} />
              <figcaption className="font-pixel text-sm">{categoryStyle[category].label}</figcaption>
            </figure>
          ))}
          <p className="text-base text-wood-700">Placeholder hut sprite, 16 × 16 at ×3, one canopy per category.</p>
        </div>
      </Section>

      <Section title="Form fields" intro="Labels above, hints before the field, errors after it with a pixel warning sign. Fields are never under 16 px, so phones do not zoom in.">
        <form className="grid max-w-3xl gap-6 sm:grid-cols-2" action="#" aria-label="Form field states (demo)">
          <TextField label="Business name" name="business" required hint="As it should appear on your stall sign." />
          <TextField label="Contact name" name="contact" defaultValue="Morag Fraser" />
          <TextField
            label="Email"
            name="email"
            type="email"
            defaultValue="morag@example"
            error="Enter a full email address, like name@example.com."
          />
          <TextField label="Plot" name="plot" defaultValue="B3" disabled hint="Chosen on the map." />
          <TextField label="Phone" name="phone" type="tel" placeholder="07700 900123" />
          <fieldset className="flex flex-col gap-3 sm:col-span-2">
            <legend className="font-pixel text-base">Consent</legend>
            <label className="flex items-start gap-3">
              <input type="checkbox" name="privacy" className="mt-1 size-5" required />
              <span>I have read the privacy policy (required).</span>
            </label>
            <label className="flex items-start gap-3">
              <input type="checkbox" name="marketing" className="mt-1 size-5" />
              <span>Send me news about next season’s markets (optional).</span>
            </label>
          </fieldset>
        </form>
      </Section>

      <Section title="Night surface" intro="The hero and map frame: night sky under a garland of string lights.">
        <div className="on-night relative overflow-hidden bg-night-800 px-6 pt-10 pb-8">
          <Garland />
          <p className="font-display text-5xl leading-none text-gold-200 sm:text-7xl">{marketName}</p>
          <p className="mt-3 max-w-prose text-lg text-snow-50">
            {formatDateRange(sample.startsOn, sample.endsOn)} · {sample.venueName}
          </p>
          <div className="mt-6 flex flex-wrap gap-4">
            <Button>Explore the market</Button>
            <Button variant="plank">Plan your visit</Button>
          </div>
        </div>
      </Section>
    </div>
  );
}

function Section({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-6 border-t-4 border-wood-900 pt-8">
      <div className="flex flex-col gap-2">
        <h2 className="font-pixel text-3xl">{title}</h2>
        {intro ? <p className="max-w-prose text-wood-700">{intro}</p> : null}
      </div>
      {children}
    </section>
  );
}

function Specimen({ name, note, children }: { name: string; note: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="font-pixel text-lg text-night-600">{name}</h3>
      {children}
      <p className="max-w-prose text-base text-wood-700">{note}</p>
    </div>
  );
}

/**
 * A row of string lights: bulbs hanging from a dark wire. One 8×8 art-pixel
 * tile repeated across the width at ×3, so pixels stay square and whole.
 */
function Garland() {
  const s = 3; // scale: one art pixel = 3 CSS pixels
  return (
    <svg aria-hidden="true" shapeRendering="crispEdges" className="absolute inset-x-0 top-2 h-6 w-full">
      <defs>
        <pattern id="garland-tile" width={16 * s} height={8 * s} patternUnits="userSpaceOnUse">
          <rect x={0} y={1 * s} width={16 * s} height={s} style={{ fill: "var(--wood-900)" }} />
          <rect x={3 * s} y={2 * s} width={2 * s} height={s} style={{ fill: "var(--wood-900)" }} />
          <rect x={2 * s} y={3 * s} width={4 * s} height={3 * s} style={{ fill: "var(--gold-500)" }} />
          <rect x={3 * s} y={3 * s} width={s} height={s} style={{ fill: "var(--gold-200)" }} />
          <rect x={11 * s} y={2 * s} width={2 * s} height={s} style={{ fill: "var(--wood-900)" }} />
          <rect x={10 * s} y={3 * s} width={4 * s} height={3 * s} style={{ fill: "var(--gold-200)" }} />
        </pattern>
      </defs>
      <rect width="100%" height={8 * s} fill="url(#garland-tile)" />
    </svg>
  );
}
