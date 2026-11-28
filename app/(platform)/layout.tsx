import Link from "next/link";
import { Container, FooterColumn, SiteFooter, SiteHeader, SiteMain } from "@/components/site-chrome";
import { site } from "@/lib/site";
import { getDefaultMarketSlug } from "@/lib/markets/slug";

/**
 * Layout for pages shared by all markets: sign-in, trader area, account,
 * admin and the legal pages. "(platform)" is a route group: the brackets
 * keep it out of the URL, so app/(platform)/login/page.tsx is just /login.
 */
export default function PlatformLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {/* straight to the default market: "/" is only a redirect, which link prefetching handles badly */}
      <SiteHeader brandHref={`/${getDefaultMarketSlug()}`} brandLabel={site.name} nav={[]} account="full" />
      <SiteMain>
        <Container>{children}</Container>
      </SiteMain>
      <SiteFooter closing={<>{site.name} · a proof of concept: all markets, traders and people are fictional.</>}>
        <FooterColumn title={site.name}>
          <p className="max-w-prose">{site.description}</p>
        </FooterColumn>
        <FooterColumn title="Legal">
          <ul className="flex flex-col">
            <li>
              <Link href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-gold-200">
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/accessibility" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-gold-200">
                Accessibility
              </Link>
            </li>
          </ul>
        </FooterColumn>
      </SiteFooter>
    </>
  );
}
