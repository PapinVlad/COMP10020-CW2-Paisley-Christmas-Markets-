import { notFound } from "next/navigation";
import { SiteFooter, SiteHeader, SiteMain } from "@/components/site-chrome";
import { getDefaultMarketSlug, isValidMarketSlug } from "@/lib/markets/slug";
import { marketFooterNav, marketNameFromSlug, marketNav, marketPaths, site } from "@/lib/site";

/**
 * Markets to prerender at build time. Other slugs render on first request.
 * Until market data exists this is just the default market; from Iteration 1
 * it lists every market from the data layer, and unknown slugs return 404.
 */
export function generateStaticParams() {
  return [{ market: getDefaultMarketSlug() }];
}

/** Layout for every public page of one market: /[market], /[market]/stalls, ... */
export default async function MarketLayout({ children, params }: LayoutProps<"/[market]">) {
  const { market } = await params;
  if (!isValidMarketSlug(market)) notFound();

  const name = marketNameFromSlug(market);

  return (
    <>
      <SiteHeader brandHref={marketPaths(market).home} brandLabel={name} nav={marketNav(market)} />
      <SiteMain>{children}</SiteMain>
      <SiteFooter nav={marketFooterNav(market)}>
        <p>
          Powered by {site.name} · proof of concept, all traders and people are fictional
        </p>
      </SiteFooter>
    </>
  );
}
