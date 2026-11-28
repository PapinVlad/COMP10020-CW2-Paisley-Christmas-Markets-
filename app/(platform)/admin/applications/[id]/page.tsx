import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DecisionForms } from "@/components/admin/decision-forms";
import { StatusBadge } from "@/components/apply/status-badge";
import { FocusOnArrival } from "@/components/focus-on-arrival";
import { PageIntro } from "@/components/page-intro";
import { getApplication, getNextPending, getStallMix } from "@/lib/admin/server";
import { formatApplicationDate } from "@/lib/applications/format";
import { requireAdmin } from "@/lib/auth/session";
import { categoryStyle, stallCategories } from "@/lib/theme/categories";
import { marketPaths } from "@/lib/site";

export const metadata: Metadata = { title: "Application", robots: { index: false } };
export const instant = false;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** /admin/applications/[id]: everything the trader sent, and the decision. */
export default async function AdminApplicationPage({ params, searchParams }: PageProps<"/admin/applications/[id]">) {
  const { id } = await params;
  await requireAdmin(`/admin/applications/${id}`);
  if (!UUID.test(id)) notFound();
  const [app, sp] = await Promise.all([getApplication(id), searchParams]);
  if (!app) notFound();
  const decided = one(sp.decided);
  const rejectedRivals = Number(one(sp.rejected) ?? 0) || 0;
  const queuePath = `/admin/applications?status=pending&market=${app.market.slug}`;
  const [mix, next] = await Promise.all([getStallMix(app.market.id), decided ? getNextPending(app.market.id, app.id) : null]);

  return (
    <>
      <p className="mb-4">
        <Link href={queuePath} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700">
          Back to the waiting applications at {app.market.name}
        </Link>
      </p>
      <PageIntro title={app.businessName}>
        <p>
          For plot <strong>{app.plot.code}</strong> at {app.market.name}, sent {formatApplicationDate(app.createdAt)}.
        </p>
      </PageIntro>

      {decided === "approved" || decided === "rejected" ? (
        <FocusOnArrival role="status" className="px-frame m-1 mb-8 flex max-w-3xl flex-col gap-2 bg-snow-200 p-4 [--frame:var(--fir-500)]">
          <p>
            {decided === "approved" ? (
              <>
                Approved. The stall is on the{" "}
                <Link href={`${marketPaths(app.market.slug).home}#map`} className="underline underline-offset-4">
                  {app.market.name} map
                </Link>{" "}
                now.
                {rejectedRivals > 0
                  ? ` ${rejectedRivals === 1 ? "1 other application" : `${rejectedRivals} other applications`} for plot ${app.plot.code} ${rejectedRivals === 1 ? "was" : "were"} rejected.`
                  : ""}
              </>
            ) : (
              "Rejected. The trader sees your note on My applications."
            )}
          </p>
          <p>
            {next ? (
              <Link href={`/admin/applications/${next.id}`} className="font-bold underline underline-offset-4">
                Next waiting: {next.businessName}, plot {next.plotCode}
              </Link>
            ) : (
              <>No other applications are waiting at {app.market.name}.</>
            )}
          </p>
        </FocusOnArrival>
      ) : null}

      <div className="flex max-w-4xl flex-col gap-10">
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={app.status} />
          {app.decidedAt ? <span className="text-ink-muted">Decided {formatApplicationDate(app.decidedAt)}</span> : null}
        </div>

        <section aria-labelledby="sent" className="px-frame m-1 flex flex-col gap-5 bg-snow-50 p-5 sm:p-7">
          <h2 id="sent" className="font-pixel text-2xl leading-tight">
            What the trader sent
          </h2>
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[12rem_minmax(0,1fr)]">
            <dt className="text-wood-700">Selling</dt>
            <dd>{categoryStyle[app.category].label}</dd>
            <dt className="text-wood-700">Products</dt>
            <dd>
              <ul className="flex flex-col gap-0.5">
                {app.products.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </dd>
            <dt className="text-wood-700">About the stall</dt>
            <dd className="max-w-prose whitespace-pre-line">{app.description || "Nothing added."}</dd>
            <dt className="text-wood-700">Contact</dt>
            <dd>{app.contactName}</dd>
            <dt className="text-wood-700">Email</dt>
            <dd className="[overflow-wrap:anywhere]">
              <a href={`mailto:${app.email}`} className="underline underline-offset-4">
                {app.email}
              </a>
            </dd>
            <dt className="text-wood-700">Phone</dt>
            <dd>
              <a href={`tel:${app.phone.replace(/[^\d+]/g, "")}`} className="underline underline-offset-4">
                {app.phone}
              </a>
            </dd>
          </dl>
          {app.adminNote ? (
            <div className="border-t-4 border-gold-500 pt-3">
              <h3 className="font-pixel text-lg">Your note to the trader</h3>
              <p className="max-w-prose">{app.adminNote}</p>
            </div>
          ) : null}
        </section>

        <section aria-labelledby="mix" className="flex flex-col gap-3">
          <h2 id="mix" className="font-pixel text-2xl leading-tight">
            Stalls at {app.market.name} now
          </h2>
          <ul className="flex flex-wrap gap-3">
            {stallCategories.map((c) => (
              <li
                key={c}
                className={`px-frame m-1 px-4 py-2 ${c === app.category ? "bg-gold-200 font-bold" : "bg-snow-50"}`}
              >
                {categoryStyle[c].label}: {mix[c]}
                {c === app.category ? <span className="sr-only"> (this application&apos;s category)</span> : null}
              </li>
            ))}
          </ul>
        </section>

        {app.status === "pending" ? (
          <>
            {app.rivals.length > 0 ? (
              <p className="px-frame m-1 bg-gold-200 p-4">
                {app.rivals.length === 1 ? "One other trader has" : `${app.rivals.length} other traders have`} also applied for plot{" "}
                <strong>{app.plot.code}</strong>.{" "}
                <Link
                  href={`/admin/applications?status=pending&market=${app.market.slug}&plot=${app.plot.code}`}
                  className="underline underline-offset-4"
                >
                  Compare the applications for {app.plot.code}
                </Link>
                .
              </p>
            ) : null}
            <DecisionForms applicationId={app.id} plotCode={app.plot.code} rivals={app.rivals} />
          </>
        ) : null}
      </div>
    </>
  );
}
