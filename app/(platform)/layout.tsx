import Link from "next/link";
import { Container, FooterColumn, SiteFooter, SiteHeader, SiteMain } from "@/components/site-chrome";
import { platformAccount, platformNav, site } from "@/lib/site";

/**
 * Layout for pages shared by all markets: sign-in, trader area, account,
 * admin and the legal pages. "(platform)" is a route group: the brackets
 * keep it out of the URL, so app/(platform)/login/page.tsx is just /login.
 */
export default function PlatformLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader brandHref="/" brandLabel={site.name} nav={platformNav} account={platformAccount} />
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
