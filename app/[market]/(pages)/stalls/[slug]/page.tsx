import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryChip } from "@/components/category-chip";
import { PageIntro } from "@/components/page-intro";
import { withNums } from "@/components/ui/num";
import { getMarketBySlug, getMarketPlots } from "@/lib/data";
import { isValidMarketSlug } from "@/lib/markets/slug";
import { marketPaths } from "@/lib/site";
import { categoryStyle } from "@/lib/theme/categories";

/*
 * Every stall's page is prerendered for every market (the market comes from the
 * layout's generateStaticParams, the stalls from here); a stall approved later is
 * rendered on its first visit and cached. Params are read directly, not inside
 * <Suspense>, so the page works without JavaScript (see NEXT_NOTES "instant").
 */
export const instant = false;

export async function generateStaticParams({ params }: { params: { market: string } }) {
  const market = isValidMarketSlug(params.market) ? await getMarketBySlug(params.market) : null;
  if (!market) return [];
  const plots = await getMarketPlots(market);
  return plots.flatMap((p) => (p.stall ? [{ slug: p.stall.slug }] : []));
}

async function load(marketSlug: string, stallSlug: string) {
  const market = isValidMarketSlug(marketSlug) ? await getMarketBySlug(marketSlug) : null;
  if (!market) return null;
  const plots = await getMarketPlots(market);
  const plot = plots.find((p) => p.stall?.slug === stallSlug);
  if (!plot?.stall) return null;
  return { market, plot, stall: plot.stall, plots };
}

export async function generateMetadata({ params }: PageProps<"/[market]/stalls/[slug]">): Promise<Metadata> {
  const { market, slug } = await params;
  const found = await load(market, slug);
  if (!found) return {};
  return {
    title: found.stall.name,
    description: found.stall.description || `${categoryStyle[found.stall.category].label} at plot ${found.plot.code}.`,
  };
}

/** /[market]/stalls/[slug]: what one stall sells, and where to find it on the map. */
export default async function StallPage({ params }: PageProps<"/[market]/stalls/[slug]">) {
  const { market: marketSlug, slug } = await params;
  const found = await load(marketSlug, slug);
  if (!found) notFound();
  const { market, plot, stall, plots } = found;
  const paths = marketPaths(market.slug);
  const label = categoryStyle[stall.category].label;
  const alike = plots.filter((p) => p.stall && p.stall.category === stall.category && p.id !== plot.id).map((p) => ({ ...p.stall!, code: p.code }));

  return (
    <>
      <p className="mb-4">
        <Link href={paths.stalls} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700">
          All stalls at {market.name}
        </Link>
      </p>

      <div className="flex flex-col gap-10 sm:flex-row sm:items-start">
        <div className="px-frame m-1 flex shrink-0 flex-col items-center gap-3 self-start bg-snow-200 p-6">
          {/* no photos yet: the stall's own hut, drawn at ×6 */}
          <span aria-hidden="true" className="hut-sprite hut-sprite-lg" data-category={stall.category} />
          <CategoryChip category={stall.category} />
        </div>

        <div className="flex min-w-0 flex-col gap-8">
          <PageIntro title={stall.name}>
            <p>
              {label} · plot <strong className="font-sans">{plot.code}</strong> at {market.venueName}
            </p>
          </PageIntro>

          {stall.description ? <p className="-mt-4 max-w-prose text-lg">{stall.description}</p> : null}

          <section aria-labelledby="counter" className="flex flex-col gap-3">
            <h2 id="counter" className="font-pixel text-2xl leading-tight">
              On the counter
            </h2>
            <ul className="flex flex-wrap gap-2">
              {stall.products.map((product) => (
                <li key={product} className="px-frame m-1 bg-snow-50 px-3 py-1">
                  {product}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="find" className="flex flex-col gap-3">
            <h2 id="find" className="font-pixel text-2xl leading-tight">
              {withNums(`Find it at plot ${plot.code}`)}
            </h2>
            <p className="max-w-prose">The map shows where the hut stands in {market.venueName}, between the paths and the other huts.</p>
            <div>
              {/* a plain link, not next/link: only a real navigation sets :target, which highlights the hut */}
              <a href={`${paths.home}#plot-${plot.code}`} className="btn">
                Find it on the map
              </a>
            </div>
          </section>
        </div>
      </div>

      {alike.length > 0 ? (
        <section aria-labelledby="alike" className="mt-14 flex flex-col gap-4 border-t-4 border-gold-500 pt-6">
          <h2 id="alike" className="font-pixel text-2xl leading-tight">
            More {label.toLowerCase()} stalls
          </h2>
          <ul className="flex flex-col gap-1">
            {alike.map((s) => (
              <li key={s.id}>
                <Link href={paths.stall(s.slug)} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700">
                  {s.name}
                </Link>{" "}
                <span className="text-ink-muted">plot {s.code}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
