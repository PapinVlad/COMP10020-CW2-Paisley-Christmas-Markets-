import { ButtonLink } from "@/components/ui/button";
import type { Market } from "@/lib/data/types";
import { formatDateRange } from "@/lib/markets/format";
import { marketPaths } from "@/lib/site";
import { MotionToggle } from "./motion-toggle";
import { NightScene } from "./night-scene";
import { OpenStatus } from "./open-status";
import { Snowfall } from "./snowfall";
import { ARCH_H, ARCH_W, Schwibbogen } from "./schwibbogen";

/**
 * The first viewport: the market's name over a night sky, when it is on and
 * whether it is open right now, the two things visitors came to do, and Santa
 * waving from inside a candle arch, standing on the snow the page is made of.
 * Behind them, from the back: the night scene (stars, moon, a distant town),
 * then the falling snow, then the content.
 */
export function Hero({ market }: { market: Market }) {
  const paths = marketPaths(market.slug);
  return (
    <section aria-labelledby="hero-title" className="hero on-night relative overflow-hidden bg-night-800 text-snow-50">
      <NightScene />
      <Snowfall />
      <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-5 px-4 pt-14 text-center">
        <h1 id="hero-title" className="font-display text-5xl leading-none text-balance text-gold-200 sm:text-7xl">
          {market.heroTitle}
        </h1>
        <p className="max-w-prose text-lg">{market.heroSubtitle}</p>
        <p className="text-lg">
          <span className="whitespace-nowrap">{formatDateRange(market.startsOn, market.endsOn)}</span>
          {" · "}
          <span className="whitespace-nowrap">{market.venueName}</span>
        </p>
        <OpenStatus
          timezone={market.timezone}
          startsOn={market.startsOn}
          endsOn={market.endsOn}
          openingHours={market.openingHours}
        />
        <div className="flex flex-wrap justify-center gap-4">
          <ButtonLink href={paths.visit}>Plan your visit</ButtonLink>
          <ButtonLink href="#map" variant="plank">
            Explore the market
          </ButtonLink>
        </div>

        <div className="hero-stage relative mt-4" style={{ ["--aw" as string]: ARCH_W, ["--ah" as string]: ARCH_H }}>
          <Schwibbogen className="absolute inset-0 h-full w-full" />
          <span aria-hidden="true" className="sprite-santa absolute bottom-0 left-1/2 -translate-x-1/2" />
          <span className="sr-only">Pixel-art Santa waving from inside a wooden candle arch.</span>
        </div>
      </div>
      <SnowEdge />
      <MotionToggle className="absolute top-2 right-2" />
    </section>
  );
}

/** A pixel snow drift: the hero's lower edge melts into the snowy page. Decorative. */
function SnowEdge() {
  const s = 3;
  const rows = ["......SSSS......", "....SSSSSSSS....", "..SSSSSSSSSSSS..", "SSSSSSSSSSSSSSSS"];
  return (
    <svg aria-hidden="true" focusable="false" shapeRendering="crispEdges" className="block h-3 w-full">
      <defs>
        <pattern id="snow-edge" width={16 * s} height={4 * s} patternUnits="userSpaceOnUse">
          {rows.flatMap((row, y) =>
            [...row].map((ch, x) =>
              ch === "S" ? (
                <rect key={`${x},${y}`} x={x * s} y={y * s} width={s} height={s} style={{ fill: "var(--snow-50)" }} />
              ) : null,
            ),
          )}
        </pattern>
      </defs>
      <rect width="100%" height={4 * s} fill="url(#snow-edge)" />
    </svg>
  );
}

