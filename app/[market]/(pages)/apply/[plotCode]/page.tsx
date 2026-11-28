import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { ApplicationForm } from "@/components/apply/application-form";
import { StatusBadge } from "@/components/apply/status-badge";
import { AuthPanel } from "@/components/auth/auth-panel";
import { SignInForm, SignUpForm } from "@/components/auth/auth-forms";
import { PageIntro } from "@/components/page-intro";
import { ButtonLink } from "@/components/ui/button";
import { withNums } from "@/components/ui/num";
import { formatApplicationDate } from "@/lib/applications/format";
import { getApplyTarget, getFreePlotCodes, getMyPendingApplication } from "@/lib/applications/server";
import { FreePlotLinks } from "@/components/free-plot-links";
import { formatDateRange } from "@/lib/markets/format";
import { signOut } from "@/lib/auth/actions";
import { getCurrentUser } from "@/lib/auth/session";
import { marketPaths } from "@/lib/site";

// Rendered per request: it reads the session and the plot's live status.
export const instant = false;

const PLOT_CODE = /^[A-Z][0-9]{1,2}$/;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

export async function generateMetadata({ params, searchParams }: PageProps<"/[market]/apply/[plotCode]">): Promise<Metadata> {
  const [{ plotCode }, sp] = await Promise.all([params, searchParams]);
  const code = decodeURIComponent(plotCode);
  // The title is what the route announcer reads after the submit redirect.
  const title = one(sp.sent) === "1" ? `Application sent: plot ${code}` : `Apply for plot ${code}`;
  return { title, robots: { index: false } };
}

function Step({ n, title, children, muted = false }: { n: number; title: string; children?: ReactNode; muted?: boolean }) {
  return (
    <section aria-labelledby={`step-${n}`} className="flex flex-col gap-5">
      <h2 id={`step-${n}`} className={`font-pixel text-3xl leading-tight ${muted ? "text-wood-700" : ""}`}>
        <span className="font-sans font-bold">{n}.</span> {title}
      </h2>
      {children}
    </section>
  );
}

/** /[market]/apply/[plotCode]: apply for one free plot. Sign-in (or sign-up) happens on the page itself. */
export default async function ApplyPage({ params, searchParams }: PageProps<"/[market]/apply/[plotCode]">) {
  const { market: slug, plotCode: raw } = await params;
  const sp = await searchParams;
  let plotCode: string;
  try {
    plotCode = decodeURIComponent(raw);
  } catch {
    notFound();
  }
  if (!PLOT_CODE.test(plotCode)) notFound();

  const target = await getApplyTarget(slug, plotCode);
  if (!target) notFound();

  const paths = marketPaths(slug);
  const applyPath = paths.apply(plotCode);
  const mapPath = `${paths.home}#map`;
  const user = await getCurrentUser();
  const pending = user ? await getMyPendingApplication(target.plot.id) : null;
  const { market, plot } = target;

  // Sent: the redirect after a successful submit lands here with ?sent=1.
  if (pending && one(sp.sent) === "1") {
    return (
      <>
        <PageIntro title="Application sent">
          <p>
            Thank you. Your application for plot {plot.code} at {market.name} has reached the organiser.
          </p>
        </PageIntro>
        <div className="px-frame m-1 flex max-w-2xl flex-col bg-snow-50">
          <div aria-hidden="true" className="canopy-stripes h-3" />
          <div role="status" className="flex flex-col gap-4 p-5 sm:p-7">
            <p className="flex flex-wrap items-center gap-3">
              <span className="font-pixel text-2xl">{withNums(`Plot ${plot.code}`)}</span>
              <StatusBadge status="pending" />
            </p>
            <h2 className="font-pixel text-xl">What happens next</h2>
            <ol className="flex list-decimal flex-col gap-2 pl-6">
              <li>The organiser reviews your application and decides.</li>
              <li>You see the decision on My applications, with a note if there is one.</li>
              <li>If it is approved, your stall appears on the market map for visitors.</li>
            </ol>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <ButtonLink href="/trader">See my applications</ButtonLink>
              <Link href={mapPath} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700">
                Back to the market map
              </Link>
            </div>
          </div>
        </div>
      </>
    );
  }

  const plotCard = (
    <div className="px-frame m-1 flex max-w-2xl items-center gap-4 bg-snow-50 p-4">
      <span aria-hidden="true" className="hut-sprite" data-category={plot.status === "free" ? "free" : undefined} />
      <div className="flex flex-col gap-1">
        <p className="font-pixel text-2xl leading-tight">{withNums(`Plot ${plot.code}`)}</p>
        <p className="text-ink-muted">
          A wooden hut plot at {market.name}, for the whole season: {formatDateRange(market.starts_on, market.ends_on)}.
        </p>
        <p>
          <Link href={paths.traders} className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700">
            Plot sizes, fees and rules
          </Link>
        </p>
      </div>
    </div>
  );

  if (plot.status !== "free" && !pending) {
    const free = await getFreePlotCodes(market.id);
    return (
      <>
        <PageIntro title={withNums(plot.status === "occupied" ? `Plot ${plot.code} is taken` : `Plot ${plot.code} is not available`)}>
          <p>
            {plot.status === "occupied"
              ? "Another trader has this plot for the season."
              : "The organiser is not letting this plot this season."}{" "}
            Other plots may still be free.
          </p>
        </PageIntro>
        {free.length > 0 ? (
          <section aria-labelledby="free-plots" className="mb-8 flex flex-col gap-3">
            <h2 id="free-plots" className="font-pixel text-2xl leading-tight">
              Free plots you can apply for
            </h2>
            <FreePlotLinks codes={free} marketSlug={slug} />
          </section>
        ) : null}
        <ButtonLink href={mapPath}>See the free plots on the map</ButtonLink>
      </>
    );
  }

  return (
    <>
      <PageIntro title={withNums(`Apply for plot ${plot.code}`)}>
        <p>
          {pending
            ? "You have already applied for this plot."
            : user
              ? "A few details about your stall. It takes about five minutes."
              : "Two steps: your account, then a few details about your stall. It takes about five minutes."}
        </p>
      </PageIntro>
      <div className="flex max-w-3xl flex-col gap-12">
        {plotCard}

        <Step n={1} title="Your account">
          {user ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <p>
                Signed in as <strong className="[overflow-wrap:anywhere]">{user.email}</strong>.
              </p>
              <form action={signOut}>
                <input type="hidden" name="from" value={applyPath} />
                <button type="submit" className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4 hover:text-wood-700">
                  Not you? Sign out
                </button>
              </form>
            </div>
          ) : (
            <div className="max-w-[30rem]">
              <AuthPanel
                tabs={[
                  { href: applyPath, label: "Sign in", current: one(sp.mode) !== "signup" },
                  { href: `${applyPath}?mode=signup`, label: "Create account", current: one(sp.mode) === "signup" },
                ]}
              >
                {/* marketing is asked once, on the application itself, for this market */}
                {one(sp.mode) === "signup" ? <SignUpForm next={applyPath} askMarketing={false} /> : <SignInForm next={applyPath} />}
              </AuthPanel>
            </div>
          )}
        </Step>

        <Step n={2} title="Your application" muted={!user || !!pending}>
          {!user ? (
            <p className="text-ink-muted">Sign in or create an account first; the form opens here straight after.</p>
          ) : pending ? (
            <div className="flex flex-col gap-3">
              <p className="flex flex-wrap items-center gap-3">
                <StatusBadge status="pending" />
                <span>
                  You applied for this plot on {formatApplicationDate(pending.created_at)} as {pending.business_name}.
                </span>
              </p>
              <p>
                <Link href="/trader" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700">
                  Follow it on My applications
                </Link>
              </p>
            </div>
          ) : (
            <ApplicationForm marketSlug={slug} marketName={market.name} plotCode={plot.code} accountEmail={user.email} />
          )}
        </Step>
      </div>
    </>
  );
}
