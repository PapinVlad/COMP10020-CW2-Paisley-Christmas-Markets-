import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { getOverview } from "@/lib/admin/server";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Admin overview", robots: { index: false } };
export const instant = false;

/** /admin: what needs attention, market by market. */
export default async function AdminOverviewPage() {
  await requireAdmin("/admin");
  const markets = await getOverview();
  const waiting = markets.reduce((n, m) => n + m.pending, 0);

  return (
    <>
      <PageIntro title="Admin overview">
        <p>
          {waiting === 0
            ? "No applications are waiting for a decision."
            : `${waiting} ${waiting === 1 ? "application is" : "applications are"} waiting for a decision.`}
        </p>
      </PageIntro>
      <div className="overflow-x-auto">
        <table className="admin-table">
          <caption className="sr-only">Applications and plots by market</caption>
          <thead>
            <tr>
              <th scope="col">Market</th>
              <th scope="col">Waiting for a decision</th>
              <th scope="col">Free plots</th>
              <th scope="col">Stalls</th>
              <th scope="col">Content</th>
            </tr>
          </thead>
          <tbody>
            {markets.map((m) => (
              <tr key={m.id}>
                <th scope="row">
                  {m.name}
                  <Link href={`/${m.slug}`} className="ml-2 inline-flex min-h-11 items-center text-base font-normal underline underline-offset-4 hover:text-wood-700">
                    public site<span className="sr-only"> of {m.name}</span>
                  </Link>
                </th>
                <td data-label="Waiting for a decision">
                  {m.pending > 0 ? (
                    <Link
                      href={`/admin/applications?status=pending&market=${m.slug}`}
                      className="inline-flex min-h-11 items-center font-bold underline underline-offset-4 hover:text-wood-700"
                    >
                      {m.pending} to review
                    </Link>
                  ) : (
                    "None"
                  )}
                </td>
                <td data-label="Free plots">{m.freePlots}</td>
                <td data-label="Stalls">{m.stalls}</td>
                <td data-label="Content">
                  <Link
                    href={`/admin/content?market=${m.slug}`}
                    className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700"
                  >
                    Edit<span className="sr-only"> {m.name}</span>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-6">
        <Link href="/admin/content" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700">
          Edit market texts, dates, hours, FAQ and theme
        </Link>
      </p>
    </>
  );
}
