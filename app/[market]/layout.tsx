import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketFooter } from "@/components/market-footer";
import { SiteHeader, SiteMain } from "@/components/site-chrome";
import { getMarketBySlug, listMarkets } from "@/lib/data";
import { isValidMarketSlug } from "@/lib/markets/slug";
import { marketNav, marketPaths } from "@/lib/site";
import { themeStyle } from "@/lib/theme/market-theme";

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

/** Layout for every public page of one market: /[market], /[market]/stalls, ... */
export default async function MarketLayout({ children, params }: LayoutProps<"/[market]">) {
  const { market: slug } = await params;
  if (!isValidMarketSlug(slug)) notFound();
  const market = await getMarketBySlug(slug);
  if (!market) notFound();

  const { nav, cta, account } = marketNav(slug);

  return (
    // The market's own palette overrides the default tokens for everything inside.
    <div className="flex flex-1 flex-col bg-snow-50" style={themeStyle(market.theme)}>
      <SiteHeader brandHref={marketPaths(slug).home} brandLabel={market.name} nav={nav} cta={cta} account={account} />
      <SiteMain>{children}</SiteMain>
      <MarketFooter market={market} />
    </div>
  );
}
