import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthPanel } from "@/components/auth/auth-panel";
import { DemoAccounts, SignInForm, SignUpForm } from "@/components/auth/auth-forms";
import { PageIntro } from "@/components/page-intro";
import demoAccounts from "@/lib/auth/demo-accounts.json";
import { applyTarget, homeForRole, loginPath, safeNextPath } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";
import { getMarketBySlug } from "@/lib/data";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

// Rendered per request (it reads the session cookie and ?mode / ?next), so it
// may block a navigation; see NEXT_NOTES "instant".
export const instant = false;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

/** /login: sign in, or create an account (?mode=signup). ?next= says where to go afterwards. */
export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const mode = one(params.mode) === "signup" ? "signup" : "signin";
  const next = safeNextPath(one(params.next));
  const linkError = one(params.error) === "link";

  const user = await getCurrentUser();
  if (user) redirect(next ?? homeForRole(user.role));

  const target = applyTarget(next);
  const market = target ? await getMarketBySlug(target.marketSlug) : null;

  return (
    <>
      <PageIntro title={mode === "signup" ? "Create an account" : "Sign in"}>
        {target && market ? (
          <p>Sign in, or create an account if you are new, to apply for a plot.</p>
        ) : mode === "signup" ? (
          <p>Traders need an account to apply for a plot and follow their applications.</p>
        ) : (
          <p>For traders and market organisers.</p>
        )}
      </PageIntro>

      {target && market ? (
        <div className="px-frame m-1 mb-10 flex max-w-[60rem] flex-col bg-snow-50">
          <div aria-hidden="true" className="canopy-stripes h-3" />
          <div className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <p className="text-lg">
              You are applying for plot <strong>{target.plotCode}</strong> at <strong>{market.name}</strong>. After you sign
              in you come straight back to your application.
            </p>
            <Link
              href={`/${market.slug}#map`}
              className="inline-flex min-h-11 shrink-0 items-center underline underline-offset-4 hover:text-wood-700"
            >
              Back to the market map
            </Link>
          </div>
        </div>
      ) : null}

      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] lg:gap-16">
        <AuthPanel
          tabs={[
            { href: loginPath(next), label: "Sign in", current: mode === "signin" },
            { href: loginPath(next, "signup"), label: "Create account", current: mode === "signup" },
          ]}
        >
          {linkError ? (
            <div role="alert" className="px-frame m-1 mb-6 bg-snow-50 p-4 font-bold text-wine-700 [--frame:var(--wine-500)]">
              <p>
                That link has expired or was already used. Sign in, or{" "}
                <Link href="/login/reset" className="underline underline-offset-4">
                  ask for a new link
                </Link>
                .
              </p>
            </div>
          ) : null}
          {mode === "signup" ? <SignUpForm next={next} /> : <SignInForm next={next} />}
        </AuthPanel>

        {mode === "signin" ? (
          // Applying for a plot is a trader task, so the trader account comes first there.
          <DemoAccounts accounts={target ? [...demoAccounts].sort((a) => (a.role === "trader" ? -1 : 1)) : demoAccounts} />
        ) : (
          <section aria-labelledby="why-account" className="flex flex-col gap-3">
            <h2 id="why-account" className="font-pixel text-2xl leading-tight">
              What we keep
            </h2>
            <p className="max-w-prose">
              Your email address and password (stored scrambled by our sign-in provider), the two choices on this form with
              the date you made them, and the applications you send. You can see, download or delete all of it on the My
              data page.
            </p>
            <p>
              <Link href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700">
                Read the privacy policy
              </Link>
            </p>
          </section>
        )}
      </div>
    </>
  );
}
