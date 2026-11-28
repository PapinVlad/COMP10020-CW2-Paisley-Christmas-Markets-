import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { site } from "@/lib/site";
import { getDefaultMarketSlug } from "@/lib/markets/slug";

/**
 * Any unknown URL: an empty plot on the snow, "This stall hasn't been built yet",
 * and the ways back. It sits outside every market's layout (it cannot know which
 * market was meant), so it carries its own small night-sky frame.
 */
export default function NotFound() {
  return (
    <main id="main" className="flex flex-1 flex-col">
      <section className="on-night flex flex-1 flex-col items-center justify-center gap-6 bg-night-800 px-4 py-16 text-center text-snow-50">
        <div aria-hidden="true" className="flex items-end gap-2">
          <span className="hut-sprite hut-sprite-lg opacity-60" data-category="free" />
          <span className="hut-sprite hut-sprite-lg" data-category="free" />
          <span className="hut-sprite hut-sprite-lg opacity-60" data-category="free" />
        </div>
        <h1 className="max-w-2xl font-display text-5xl leading-none text-balance text-gold-200 sm:text-6xl">
          This stall hasn&apos;t been built yet
        </h1>
        <p className="max-w-prose text-lg">
          There is nothing at this address: page not found. It may have moved, or the link has a typo.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <ButtonLink href={`/${getDefaultMarketSlug()}`}>Back to the market</ButtonLink>
        </div>
        <p className="text-base">
          <Link href="/privacy" className="underline underline-offset-4">
            Privacy
          </Link>{" "}
          · {site.name}
        </p>
      </section>
    </main>
  );
}
