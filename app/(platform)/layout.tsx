import { SiteFooter, SiteHeader, SiteMain } from "@/components/site-chrome";
import { platformFooterNav, platformNav, site } from "@/lib/site";

/**
 * Layout for pages shared by all markets: sign-in, trader area, account,
 * admin and the legal pages. "(platform)" is a route group: the brackets
 * keep it out of the URL, so app/(platform)/login/page.tsx is just /login.
 */
export default function PlatformLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader brandHref="/" brandLabel={site.name} nav={platformNav} />
      <SiteMain>{children}</SiteMain>
      <SiteFooter nav={platformFooterNav}>
        <p>{site.name} · proof of concept, all traders and people are fictional</p>
      </SiteFooter>
    </>
  );
}
