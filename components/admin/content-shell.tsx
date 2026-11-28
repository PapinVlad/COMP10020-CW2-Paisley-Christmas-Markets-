import type { ReactNode } from "react";
import { SubNav } from "@/components/admin/sub-nav";
import { PageIntro } from "@/components/page-intro";
import { Button } from "@/components/ui/button";
import type { AdminMarket } from "@/lib/admin/server";

/**
 * The frame of every content section: which market is being edited (a GET
 * form, so switching works without JavaScript) and the four sections.
 */
export function ContentShell({
  markets,
  market,
  section,
  children,
}: {
  markets: AdminMarket[];
  market: AdminMarket;
  section: string;
  children: ReactNode;
}) {
  const q = `?market=${market.slug}`;
  return (
    <>
      <PageIntro title={`Content: ${section}`}>
        <p>
          Editing <strong>{market.name}</strong>. Saved changes show on its public pages at once.{" "}
          <a href={`/${market.slug}`} target="_blank" className="underline underline-offset-4">
            Open the public site (new tab)
          </a>
        </p>
      </PageIntro>
      {markets.length > 1 ? (
        <form method="get" className="mb-6 flex flex-wrap items-end gap-3" aria-label="Choose a market">
          <label className="flex flex-col gap-1.5">
            <span className="font-pixel text-lg">Market</span>
            <select name="market" defaultValue={market.slug} className="field-input px-frame min-w-56">
              {markets.map((m) => (
                <option key={m.slug} value={m.slug}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" variant="plank">
            Switch market
          </Button>
        </form>
      ) : null}
      <div className="mb-8">
        <SubNav
          label="Content sections"
          items={[
            { href: `/admin/content${q}`, label: "Texts", exact: true },
            { href: `/admin/content/hours${q}`, label: "Dates and hours" },
            { href: `/admin/content/faq${q}`, label: "FAQ" },
            { href: `/admin/content/theme${q}`, label: "Theme" },
          ]}
        />
      </div>
      {children}
    </>
  );
}
