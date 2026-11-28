import Link from "next/link";
import { FooterColumn, SiteFooter } from "@/components/site-chrome";
import type { Market } from "@/lib/data/types";
import { formatDateRange } from "@/lib/markets/format";
import { groupWeeklyHours } from "@/lib/markets/hours";
import { marketPaths, site } from "@/lib/site";

const linkClass = "inline-flex min-h-11 items-center underline underline-offset-4 hover:text-gold-200";

/** Footer for a market's pages: where, when, and the links nobody should have to hunt for. */
export function MarketFooter({ market }: { market: Market }) {
  const paths = marketPaths(market.slug);
  return (
    <SiteFooter
      closing={
        <>
          Powered by {site.name} · a proof of concept: {market.name} and all its traders are fictional.
        </>
      }
    >
      <FooterColumn title={market.name}>
        <address className="not-italic">
          {/* Skip the venue line when the address already starts with it. */}
          {market.address.startsWith(market.venueName) ? null : (
            <>
              {market.venueName}
              <br />
            </>
          )}
          {market.address}
        </address>
        <p>
          <Link href={`${paths.visit}#getting-here`} className={linkClass}>
            How to get here
          </Link>
        </p>
      </FooterColumn>

      <FooterColumn title="Opening hours">
        <p>{formatDateRange(market.startsOn, market.endsOn)}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 tabular-nums">
          {groupWeeklyHours(market.openingHours.weekly).map((g) => (
            <div key={g.days} className="contents">
              <dt className="font-pixel">{g.days}</dt>
              <dd>{g.hours}</dd>
            </div>
          ))}
        </dl>
        {market.openingHours.exceptions.length ? (
          <p className="text-base">
            Some days differ:{" "}
            <Link href={`${paths.visit}#hours`} className="underline underline-offset-4 hover:text-gold-200">
              see all dates
            </Link>
            .
          </p>
        ) : null}
      </FooterColumn>

      <FooterColumn title="More">
        <ul className="flex flex-col">
          <li>
            <Link href={paths.faq} className={linkClass}>
              FAQ
            </Link>
          </li>
          <li>
            <Link href="/privacy" className={linkClass}>
              Privacy
            </Link>
          </li>
          <li>
            <Link href="/accessibility" className={linkClass}>
              Accessibility
            </Link>
          </li>
          <li>
            <Link href="/login" className={linkClass}>
              Trader and organiser sign-in
            </Link>
          </li>
        </ul>
      </FooterColumn>
    </SiteFooter>
  );
}
