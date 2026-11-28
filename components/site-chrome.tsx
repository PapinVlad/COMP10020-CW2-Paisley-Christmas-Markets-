import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { AccountNav } from "@/components/account-nav";
import { Garland } from "@/components/garland";
import { MotionToggle } from "@/components/hero/motion-toggle";
import { MainNav } from "@/components/main-nav";
import { MobileMenu } from "@/components/mobile-menu";
import { NavList, type NavListProps } from "@/components/nav-list";
import { ButtonLink } from "@/components/ui/button";
import type { NavItem } from "@/lib/site";

/**
 * Navigation whose links are in the static HTML shell straight away (fallback);
 * the "current page" highlight streams in once the URL is known.
 */
export function Nav(props: Omit<NavListProps, "pathname">) {
  return (
    <Suspense fallback={<NavList {...props} pathname={null} />}>
      <MainNav {...props} />
    </Suspense>
  );
}

type SiteHeaderProps = {
  brandHref: string;
  brandLabel: string;
  nav: readonly NavItem[];
  /** The one highlighted action, e.g. "For traders". */
  cta?: NavItem;
  /** The account end of the header: "compact" on market pages, "full" (adds My data) on shared pages. */
  account?: "full" | "compact";
};

/**
 * Header on a night sky with a garland of string lights along its lower edge.
 * From xl (1280px) up the links sit in a row; below that they fold into a Menu button
 * (at 18px, the pixel face's floor, a signed-in market header does not fit in one row at 1024px).
 */
export function SiteHeader({ brandHref, brandLabel, nav, cta, account = "compact" }: SiteHeaderProps) {
  return (
    <header className="on-night relative z-30 bg-night-800 text-snow-50">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-4 py-2 xl:min-h-20">
        <Link href={brandHref} className="inline-flex min-h-11 items-center gap-3">
          <span aria-hidden="true" className="sprite-brand shrink-0" />
          <span className="font-pixel text-lg leading-tight text-balance sm:text-xl">{brandLabel}</span>
        </Link>

        <div className="hidden items-center gap-2 xl:flex">
          {nav.length > 0 ? <Nav items={nav} label="Main" /> : null}
          {cta ? (
            <ButtonLink href={cta.href} className="ml-2">
              {cta.label}
            </ButtonLink>
          ) : null}
          <AccountNav variant={account} />
        </div>

        <MobileMenu>
          <div className="flex flex-col gap-4">
            {nav.length > 0 ? <Nav items={nav} label="Main" orientation="column" /> : null}
            <AccountNav orientation="column" variant={account} />
            {cta ? (
              <div>
                <ButtonLink href={cta.href}>{cta.label}</ButtonLink>
              </div>
            ) : null}
          </div>
        </MobileMenu>
      </div>
      <Garland id="header-garland" className="absolute inset-x-0 -bottom-3" />
    </header>
  );
}

/** The <main> landmark that the skip link jumps to. Full width: pages choose their own columns. */
export function SiteMain({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="flex w-full flex-1 flex-col">
      {children}
    </main>
  );
}

/** The standard text column for ordinary pages. */
export function Container({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-6xl px-4 pt-12 pb-16">{children}</div>;
}

/** Footer shell: a dark-timber beam on top, columns inside, a closing line at the bottom. */
export function SiteFooter({ children, closing }: { children: ReactNode; closing: ReactNode }) {
  return (
    <footer className="on-night border-t-8 border-wood-900 bg-night-800 text-snow-50">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
      <div className="border-t-2 border-night-600">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4">
          <p className="text-base">{closing}</p>
          {/* the garland and the map's walkers move on every page, so every page can stop them */}
          <MotionToggle />
        </div>
      </div>
    </footer>
  );
}

export function FooterColumn({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-pixel text-lg text-gold-200">{title}</h2>
      {children}
    </section>
  );
}
