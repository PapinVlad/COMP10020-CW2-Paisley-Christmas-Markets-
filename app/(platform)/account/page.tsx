import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { DeleteAccountForm } from "@/components/account/delete-account-form";
import { StatusBadge } from "@/components/apply/status-badge";
import { FocusOnArrival } from "@/components/focus-on-arrival";
import { PageIntro } from "@/components/page-intro";
import { Button } from "@/components/ui/button";
import { setMarketingConsent } from "@/lib/account/actions";
import { currentMarketing, getMyData } from "@/lib/account/server";
import { formatApplicationDate } from "@/lib/applications/format";
import type { ApplicationStatus } from "@/lib/applications/schema";
import demoAccounts from "@/lib/auth/demo-accounts.json";
import { loginPath } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";
import { categoryStyle, type StallCategory } from "@/lib/theme/categories";

export const metadata: Metadata = { title: "My data", robots: { index: false } };
export const instant = false;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

const PURPOSE: Record<string, string> = {
  privacy_policy: "Privacy policy (needed for an account and for applications)",
  marketing: "News from markets by email",
};

function Section({ id, title, children, danger = false }: { id: string; title: string; children: ReactNode; danger?: boolean }) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`flex scroll-mt-6 flex-col gap-4 border-t-4 pt-6 ${danger ? "border-wine-700" : "border-gold-500"}`}
    >
      <h2 id={`${id}-title`} className="font-pixel text-2xl leading-tight">
        {title}
      </h2>
      {children}
    </section>
  );
}

const time = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/London" }).format(new Date(iso));

/** /account: everything we store about you; download it, change your email preference, or delete it all. */
export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const user = await getCurrentUser();
  if (!user) redirect(loginPath("/account"));
  const [data, sp] = await Promise.all([getMyData(user), searchParams]);
  const marketing = currentMarketing(data.consents);
  const consentResult = one(sp.consent);
  const isDemo = demoAccounts.some((a) => a.email === user.email);

  return (
    <>
      <PageIntro title="My data">
        <p>
          Everything this site stores about you, every field of it. Download a copy, change what you agreed to, or delete it all.{" "}
          <Link href="/privacy" className="underline underline-offset-4">
            Why we keep it, and for how long
          </Link>
          .
        </p>
      </PageIntro>

      <div className="flex max-w-3xl flex-col gap-12">
        <Section id="account" title="Your account">
          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[12rem_minmax(0,1fr)]">
            <dt className="text-wood-700">Email</dt>
            <dd className="font-bold [overflow-wrap:anywhere]">{data.account.email}</dd>
            <dt className="text-wood-700">Display name</dt>
            <dd>{data.account.displayName ?? "None given"}</dd>
            <dt className="text-wood-700">Account type</dt>
            <dd>{data.account.role === "admin" ? "Market organiser" : "Trader"}</dd>
            <dt className="text-wood-700">Created</dt>
            <dd>{data.account.createdAt ? time(data.account.createdAt) : "Unknown"}</dd>
            <dt className="text-wood-700">Password</dt>
            <dd>Stored only as a scrambled hash by our sign-in provider. Nobody can read it.</dd>
          </dl>
        </Section>

        <Section id="download" title="Download a copy">
          <p>
            Everything on this page in one file: your account, every application with all its answers, your stall if you have one, and every
            consent with its date and time. It is a JSON file, which other services and spreadsheets can import; you do not need it to read
            your data, which is all on this page.
          </p>
          <p>
            <a href="/account/export" download className="btn">
              Download my data (JSON)
            </a>
          </p>
        </Section>

        <Section id="emails" title="Emails from markets">
          {consentResult ? (
            <FocusOnArrival
              role={consentResult === "error" ? "alert" : "status"}
              className={`px-frame m-1 p-4 ${consentResult === "error" ? "bg-snow-50 font-bold text-wine-700 [--frame:var(--wine-500)]" : "bg-snow-200 [--frame:var(--fir-500)]"}`}
            >
              <p>
                {consentResult === "error"
                  ? "Your choice could not be saved. Try again in a moment."
                  : consentResult === "same"
                    ? `No change: you had already said ${marketing ? "yes" : "no"}.`
                    : consentResult === "yes"
                    ? "Saved: markets may send you news by email."
                    : "Saved: no news emails. You still get emails about your account and applications."}
              </p>
            </FocusOnArrival>
          ) : null}
          <form action={setMarketingConsent} className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-2">Can markets send you news by email (new seasons, events)?</legend>
              {[
                { value: "yes", label: "Yes, send me news" },
                { value: "no", label: "No news emails" },
              ].map((o) => (
                <label key={o.value} className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input type="radio" name="marketing" value={o.value} defaultChecked={marketing === (o.value === "yes")} className="h-6 w-6 accent-[var(--night-800)]" />
                  {o.label}
                </label>
              ))}
            </fieldset>
            <div>
              <Button type="submit" variant="plank">
                Save my choice
              </Button>
            </div>
          </form>
          <details className="disclosure px-frame m-1 bg-snow-50">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-4 p-4 font-bold">
              <span>Your consent history ({data.consents.length} {data.consents.length === 1 ? "record" : "records"})</span>
              <span aria-hidden="true" className="disclosure-hint font-normal underline underline-offset-4" />
            </summary>
            <div className="overflow-x-auto border-t-2 border-snow-200 p-4">
              <table className="admin-table">
                <caption className="sr-only">Your consents, newest first</caption>
                <thead>
                  <tr>
                    <th scope="col">When</th>
                    <th scope="col">What</th>
                    <th scope="col">Your answer</th>
                  </tr>
                </thead>
                <tbody>
                  {data.consents.map((c, i) => (
                    <tr key={`${c.createdAt}-${c.purpose}-${i}`}>
                      <td data-label="When">{time(c.createdAt)}</td>
                      <td data-label="What">{PURPOSE[c.purpose] ?? c.purpose}</td>
                      <td data-label="Your answer">{c.granted ? "Yes" : "No"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </Section>

        <Section id="applications" title="Your applications">
          {data.applications.length === 0 ? (
            <p>You have not applied for a plot.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {data.applications.map((a) => (
                <li key={a.id}>
                  <details className="disclosure px-frame m-1 bg-snow-50">
                    <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 p-4">
                      <StatusBadge status={a.status as ApplicationStatus} />
                      <span className="flex-1">
                        {a.businessName}, plot {a.plot} at {a.market}, sent {formatApplicationDate(a.sentAt)}
                      </span>
                      <span aria-hidden="true" className="disclosure-hint underline underline-offset-4" />
                    </summary>
                    <dl className="grid gap-x-6 gap-y-2 border-t-2 border-snow-200 p-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
                      <dt className="text-wood-700">Business name</dt>
                      <dd>{a.businessName}</dd>
                      <dt className="text-wood-700">Selling</dt>
                      <dd>{categoryStyle[a.category as StallCategory]?.label ?? a.category}</dd>
                      <dt className="text-wood-700">Products</dt>
                      <dd>{a.products.join(", ")}</dd>
                      <dt className="text-wood-700">About the stall</dt>
                      <dd className="whitespace-pre-line">{a.description || "Nothing added"}</dd>
                      <dt className="text-wood-700">Contact name</dt>
                      <dd>{a.contactName}</dd>
                      <dt className="text-wood-700">Email</dt>
                      <dd className="[overflow-wrap:anywhere]">{a.email}</dd>
                      <dt className="text-wood-700">Phone</dt>
                      <dd>{a.phone}</dd>
                      <dt className="text-wood-700">Sent</dt>
                      <dd>{time(a.sentAt)}</dd>
                      <dt className="text-wood-700">Decided</dt>
                      <dd>{a.decidedAt ? time(a.decidedAt) : "Not yet"}</dd>
                      <dt className="text-wood-700">Organiser&apos;s note</dt>
                      <dd>{a.organiserNote ?? "None"}</dd>
                    </dl>
                  </details>
                </li>
              ))}
            </ul>
          )}
          {data.stalls.length > 0 ? (
            <p>
              Your stall on the map:{" "}
              {data.stalls.map((s) => `${s.name} (plot ${s.plot} at ${s.market})`).join("; ")}.
            </p>
          ) : null}
          {data.applications.length > 0 ? (
            <p>
              <Link href="/trader" className="inline-flex min-h-11 items-center underline underline-offset-4">
                Follow them on My applications
              </Link>
            </p>
          ) : null}
        </Section>

        <Section id="delete" title="Delete your account" danger>
          <p>This cannot be undone. Deleting your account removes, straight away:</p>
          <ul className="list-disc pl-6">
            <li>your account and sign-in;</li>
            {data.applications.length > 0 ? (
              <li>
                {data.applications.length === 1
                  ? "your application, whatever its status;"
                  : `your ${data.applications.length} applications, whatever their status;`}
              </li>
            ) : null}
            <li>every consent record above;</li>
            {data.stalls.length > 0 ? (
              <li>
                your stall{data.stalls.length > 1 ? "s" : ""} ({data.stalls.map((s) => `${s.name}, plot ${s.plot}`).join("; ")}): it
                disappears from the market map and the plot becomes free.
              </li>
            ) : null}
          </ul>
          <p>
            <a href="#download" className="underline underline-offset-4">
              Download a copy first
            </a>{" "}
            if you want to keep one.
          </p>
          {isDemo ? (
            <p className="px-frame m-1 bg-snow-200 p-4">
              This is a shared demo account, so it cannot be deleted. Create your own account to try deleting it.
            </p>
          ) : (
            <DeleteAccountForm />
          )}
        </Section>
      </div>
    </>
  );
}
