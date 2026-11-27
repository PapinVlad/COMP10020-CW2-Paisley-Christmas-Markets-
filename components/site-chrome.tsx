import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { MainNav } from "@/components/main-nav";
import { NavList } from "@/components/nav-list";
import type { NavItem } from "@/lib/site";

/**
 * Navigation whose links are in the static HTML shell straight away (fallback);
 * the "current page" highlight streams in once the URL is known.
 */
export function Nav({ items, label }: { items: readonly NavItem[]; label: string }) {
  return (
    <Suspense fallback={<NavList items={items} label={label} pathname={null} />}>
      <MainNav items={items} label={label} />
    </Suspense>
  );
}

type SiteHeaderProps = {
  brandHref: string;
  brandLabel: string;
  nav: readonly NavItem[];
};

/** Header shared by market pages and platform pages. Mobile menu comes in Iteration 1. */
export function SiteHeader({ brandHref, brandLabel, nav }: SiteHeaderProps) {
  return (
    <header className="bg-night text-snow">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <Link href={brandHref} className="inline-flex min-h-11 items-center text-xl font-bold">
          {brandLabel}
        </Link>
        <Nav items={nav} label="Main" />
      </div>
    </header>
  );
}

type SiteFooterProps = {
  nav: readonly NavItem[];
  children?: ReactNode;
};

export function SiteFooter({ nav, children }: SiteFooterProps) {
  return (
    <footer className="bg-night text-snow">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm">{children}</div>
        <Nav items={nav} label="Footer" />
      </div>
    </footer>
  );
}

/** The <main> landmark that the skip link jumps to. */
export function SiteMain({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
      {children}
    </main>
  );
}
