import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/apply/status-badge";
import { PageIntro } from "@/components/page-intro";
import { Button } from "@/components/ui/button";
import { listAdminMarkets, listApplications } from "@/lib/admin/server";
import { formatApplicationDate, statusText } from "@/lib/applications/format";
import { applicationStatuses, type ApplicationStatus } from "@/lib/applications/schema";
import { requireAdmin } from "@/lib/auth/session";
import { categoryStyle } from "@/lib/theme/categories";

export const metadata: Metadata = { title: "Applications", robots: { index: false } };
export const instant = false;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

/** /admin/applications: the queue, filtered by status (pending first) and market. A GET form, so filters work without JavaScript and can be bookmarked. */
export default async function AdminApplicationsPage({ searchParams }: PageProps<"/admin/applications">) {
  await requireAdmin("/admin/applications");
  const sp = await searchParams;
  const statusParam = one(sp.status);
  const status: ApplicationStatus | "all" =
    statusParam === "all" || (applicationStatuses as readonly string[]).includes(statusParam ?? "")
      ? (statusParam as ApplicationStatus | "all")
      : "pending";
  const markets = await listAdminMarkets();
  const market = markets.find((m) => m.slug === one(sp.market)) ?? null;
  const plotCode = market && /^[A-Z][0-9]{1,2}$/.test(one(sp.plot) ?? "") ? one(sp.plot) : null;
  const applications = await listApplications({ status, marketId: market?.id ?? null, plotCode });
  // plots with more than one application waiting: the organiser has to choose between them
  const waitingPerPlot = new Map<string, number>();
  for (const a of applications) {
    if (a.status === "pending") waitingPerPlot.set(a.plot.id, (waitingPerPlot.get(a.plot.id) ?? 0) + 1);
  }

  const phrase: Record<ApplicationStatus, string> = {
    pending: "waiting for a decision",
    approved: "approved",
    rejected: "not accepted",
    withdrawn: "withdrawn",
  };
  const where = market ? ` at ${market.name}${plotCode ? `, plot ${plotCode}` : ""}` : "";
  const what = status === "all" ? "" : ` ${phrase[status]}`;
  const n = applications.length;
  // "3 applications waiting for a decision at Paisley Christmas Markets."
  const summary = n === 0 ? `No applications${what}${where}.` : `${n} ${n === 1 ? "application" : "applications"}${what}${where}.`;
  const describe = `Applications${what}${where}`;

  return (
    <>
      <PageIntro title="Applications">
        <p>Newest first. Open one to see everything the trader sent, then approve or reject it.</p>
      </PageIntro>

      <form method="get" className="mb-8 flex flex-wrap items-end gap-4" aria-label="Filter applications">
        <label className="flex flex-col gap-1.5">
          <span className="font-pixel text-lg">Status</span>
          <select name="status" defaultValue={status} className="field-input px-frame min-w-48">
            {applicationStatuses.map((s) => (
              <option key={s} value={s}>
                {statusText[s].label}
              </option>
            ))}
            <option value="all">Any status</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-pixel text-lg">Market</span>
          <select name="market" defaultValue={market?.slug ?? ""} className="field-input px-frame min-w-48">
            <option value="">All markets</option>
            {markets.map((m) => (
              <option key={m.slug} value={m.slug}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        {plotCode ? <input type="hidden" name="plot" value={plotCode} /> : null}
        <Button type="submit" variant="plank" className="mb-0.5">
          Show
        </Button>
        {plotCode ? (
          <Link
            href={`/admin/applications?status=${status}&market=${market!.slug}`}
            className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700"
          >
            Show every plot
          </Link>
        ) : null}
      </form>

      <p role="status" className="mb-4 text-ink-muted">
        {summary}
      </p>

      {applications.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="admin-table">
            <caption className="sr-only">{describe}</caption>
            <thead>
              <tr>
                <th scope="col">Business</th>
                <th scope="col">Market and plot</th>
                <th scope="col">Selling</th>
                <th scope="col">Sent</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((a) => (
                <tr key={a.id}>
                  <th scope="row">
                    <Link
                      href={`/admin/applications/${a.id}`}
                      className="inline-flex min-h-11 items-center font-bold underline underline-offset-4 hover:text-wood-700"
                    >
                      {a.businessName}
                    </Link>
                  </th>
                  <td data-label="Market and plot">
                    {a.market.name}, plot <strong>{a.plot.code}</strong>
                    {(waitingPerPlot.get(a.plot.id) ?? 0) > 1 ? (
                      <span className="ml-2 inline-block bg-gold-200 px-2 text-base">{waitingPerPlot.get(a.plot.id)} applying</span>
                    ) : null}
                  </td>
                  <td data-label="Selling">{categoryStyle[a.category].label}</td>
                  <td data-label="Sent">{formatApplicationDate(a.createdAt)}</td>
                  <td data-label="Status">
                    <StatusBadge status={a.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}
