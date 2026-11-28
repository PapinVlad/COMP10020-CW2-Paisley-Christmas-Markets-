import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { StatusBadge } from "@/components/apply/status-badge";
import { PageIntro } from "@/components/page-intro";
import { FocusOnArrival } from "@/components/focus-on-arrival";
import { WithdrawButton } from "@/components/trader/withdraw-button";
import { withNums } from "@/components/ui/num";
import { formatApplicationDate, statusText } from "@/lib/applications/format";
import { getMyApplications } from "@/lib/applications/server";
import { loginPath } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";
import { listMarkets } from "@/lib/data";
import { categoryStyle } from "@/lib/theme/categories";
import { marketPaths } from "@/lib/site";

export const metadata: Metadata = { title: "My applications", robots: { index: false } };

// Per request: it reads the session.
export const instant = false;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

/** /trader: the signed-in trader's applications across all markets. */
export default async function TraderPage({ searchParams }: PageProps<"/trader">) {
  const user = await getCurrentUser();
  if (!user) redirect(loginPath("/trader"));

  const [applications, sp] = await Promise.all([getMyApplications(), searchParams]);
  const withdrawn = one(sp.withdrawn);

  return (
    <>
      <PageIntro title="My applications">
        <p>Your plot applications at every market, newest first, with what the organiser decided.</p>
      </PageIntro>

      {withdrawn ? (
        <FocusOnArrival
          role={withdrawn === "error" ? "alert" : "status"}
          className={`px-frame m-1 mb-8 max-w-2xl p-4 ${withdrawn === "error" ? "bg-snow-50 font-bold text-wine-700 [--frame:var(--wine-500)]" : "bg-snow-200"}`}
        >
          <p>
            {withdrawn === "error"
              ? "That application could not be withdrawn. It may already have been decided; check its status below."
              : `Your application for plot ${withdrawn} is withdrawn.`}
          </p>
        </FocusOnArrival>
      ) : null}

      {applications.length === 0 ? <EmptyState /> : null}

      <ul className="flex max-w-3xl flex-col gap-6">
        {applications.map((a) => (
          <li key={a.id} className="px-frame m-1 flex flex-col gap-4 bg-snow-50 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <h2 className="font-pixel text-2xl leading-tight">{withNums(`Plot ${a.plotCode}`)}</h2>
                <p>
                  <Link href={marketPaths(a.market.slug).home} className="underline underline-offset-4 hover:text-wood-700">
                    {a.market.name}
                  </Link>
                </p>
              </div>
              <StatusBadge status={a.status} />
            </div>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-1">
              <dt className="text-wood-700">Business</dt>
              <dd className="font-bold">{a.businessName}</dd>
              <dt className="text-wood-700">Selling</dt>
              <dd>{categoryStyle[a.category].label}</dd>
              <dt className="text-wood-700">Sent</dt>
              <dd>{formatApplicationDate(a.createdAt)}</dd>
              {a.decidedAt ? (
                <>
                  <dt className="text-wood-700">Decided</dt>
                  <dd>{formatApplicationDate(a.decidedAt)}</dd>
                </>
              ) : null}
            </dl>
            <p className="text-ink-muted">{statusText[a.status].meaning}</p>
            {a.adminNote ? (
              <div className="border-t-4 border-gold-500 pt-3">
                <h3 className="font-pixel text-lg">Note from the organiser</h3>
                <p className="max-w-prose">{a.adminNote}</p>
              </div>
            ) : null}
            <p className="flex flex-wrap gap-x-6">
              <Link href={`${marketPaths(a.market.slug).home}#map`} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700">
                {a.status === "withdrawn" || a.status === "rejected" ? `Apply for another plot at ${a.market.name}` : `See the market map`}
              </Link>
              {a.status === "approved" ? (
                <Link href="/trader/stall" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4 hover:text-wood-700">
                  Edit your stall
                </Link>
              ) : null}
            </p>
            {a.status === "pending" ? <WithdrawButton id={a.id} plotCode={a.plotCode} /> : null}
          </li>
        ))}
      </ul>
    </>
  );
}

async function EmptyState() {
  const markets = await listMarkets();
  return (
    <div className="flex max-w-2xl flex-col gap-3">
      <h2 className="font-pixel text-2xl leading-tight">No applications yet</h2>
      <p>Pick a free plot on a market map and apply for it. Your applications appear here.</p>
      <ul className="flex flex-col">
        {markets.map((m) => (
          <li key={m.slug}>
            <Link href={marketPaths(m.slug).traders} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700">
              Trade at {m.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
