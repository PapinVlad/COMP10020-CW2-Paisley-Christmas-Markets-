import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { MarketFooter } from "@/components/market-footer";
import { SiteHeader, SiteMain } from "@/components/site-chrome";
import { getMarketBySlug, listMarkets } from "@/lib/data";
import { isValidMarketSlug } from "@/lib/markets/slug";
import { marketNav, marketPaths } from "@/lib/site";
import { themeStyle } from "@/lib/theme/market-theme";

/*
 * This layout is allowed to block a navigation (Cache Components "instant" check).
 * It reads the market slug to theme the whole site, so it only re-renders when a
 * visitor moves to a different market, which in production is a different domain.
 * Navigations inside one market keep this layout and stay instant; the pages below
 * read their params inside <Suspense>.
 */
export const instant = false;

/** Every market in the data layer is prerendered at build time. */
export async function generateStaticParams() {
  const markets = await listMarkets();
  return markets.map((m) => ({ market: m.slug }));
}

export async function generateMetadata({ params }: LayoutProps<"/[market]">): Promise<Metadata> {
  const { market: slug } = await params;
  const market = isValidMarketSlug(slug) ? await getMarketBySlug(slug) : null;
  if (!market) return {};
  return {
    title: { default: market.name, template: `%s · ${market.name}` },
    description: market.description,
  };
}

/** The status bar takes this market's own night blue (its theme can override the default). */
export async function generateViewport({ params }: LayoutProps<"/[market]">): Promise<Viewport> {
  const { market: slug } = await params;
  const market = isValidMarketSlug(slug) ? await getMarketBySlug(slug) : null;
  return { themeColor: market?.theme.palette["night-800"] ?? "#1e2f57" };
}

/** Layout for every public page of one market: /[market], /[market]/stalls, ... */
export default async function MarketLayout({ children, params }: LayoutProps<"/[market]">) {
  const { market: slug } = await params;
  if (!isValidMarketSlug(slug)) notFound();
  const market = await getMarketBySlug(slug);
  if (!market) notFound();

  const { nav, cta } = marketNav(slug);

  return (
    // The market's own palette overrides the default tokens for everything inside.
    <div className="flex flex-1 flex-col bg-snow-50" style={themeStyle(market.theme)}>
      <SiteHeader brandHref={marketPaths(slug).home} brandLabel={market.name} nav={nav} cta={cta} />
      <SiteMain>{children}</SiteMain>
      <MarketFooter market={market} />
    </div>
  );
}
