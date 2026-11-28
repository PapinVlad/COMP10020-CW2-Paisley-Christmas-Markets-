import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageIntro } from "@/components/page-intro";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "Who is responsible for your data, what this site keeps, why, where, for how long, and your rights.",
};

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="flex scroll-mt-6 flex-col gap-3">
      <h2 id={`${id}-title`} className="font-pixel text-2xl leading-tight text-balance">
        {title}
      </h2>
      {children}
    </section>
  );
}

const link = "underline underline-offset-4 hover:text-wood-700";

const rows: { data: string; why: string; basis: string; kept: string }[] = [
  {
    data: "Email address and password (stored only as a hash)",
    why: "To sign you in, and to know whose applications are whose",
    basis: "Contract: you asked for an account",
    kept: "Until you delete your account",
  },
  {
    data: "Your answers in an application: business name, contact name, email, phone, what you sell",
    why: "So the market's organiser can decide and reach you about your stall",
    basis: "Contract: steps you asked for before trading",
    kept: "Until you delete your account (see below)",
  },
  {
    data: "Your stall, if approved: name, category, description, products",
    why: "To show visitors what you sell, on the market map",
    basis: "Contract",
    kept: "Until the organiser removes it or you delete your account",
  },
  {
    data: "News emails: yes or no, with the date and time of each answer",
    why: "To send seasonal news only to people who said yes",
    basis: "Consent, which you can withdraw at any time",
    kept: "Until you say no or delete your account",
  },
  {
    data: "That you confirmed you read this policy, with the date and time",
    why: "To show when you were told how your data is used",
    basis: "Legal obligation (accountability)",
    kept: "Until you delete your account",
  },
];

/** /privacy: plain-language privacy policy (NFR-05). Every claim here is what the code does. */
export default function PrivacyPage() {
  return (
    <>
      <PageIntro title="Privacy policy">
        <p>
          What this site keeps about you, why, where, and for how long. To see, download or delete your own data, go to{" "}
          <Link href="/account" className={link}>
            My data
          </Link>
          . {site.name} is a proof of concept: the markets, traders and people in it are fictional, but everything below describes what the
          site really does.
        </p>
      </PageIntro>

      <div className="flex max-w-3xl flex-col gap-10 [&_li]:text-pretty [&_p]:max-w-prose">
        <Section id="who" title="Who is responsible">
          <p>
            Each market on this site is run by its own organiser. When you apply for a plot, that market&apos;s organiser decides what
            happens with your application: for it, they are the controller of your data. {site.name} runs the platform, your account and
            sign-in, and processes your application on the organiser&apos;s behalf.
          </p>
        </Section>

        <Section id="visitors" title="If you only visit">
          <p>
            Browsing the market pages needs no account and stores nothing about you. There is no analytics, no advertising, no tracking
            pixel and no third-party script. Maps open on OpenStreetMap only if you follow the link. Our hosting keeps short technical logs
            of requests (address, time, page) for a few days, to keep the site running.
          </p>
        </Section>

        <Section id="data" title="What we keep, why, and for how long">
          <div className="overflow-x-auto">
            <table className="admin-table">
              <caption className="sr-only">Personal data, purpose, legal basis and retention</caption>
              <thead>
                <tr>
                  <th scope="col">Data</th>
                  <th scope="col">Why</th>
                  <th scope="col">Legal basis</th>
                  <th scope="col">Kept</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.data}>
                    <th scope="row" className="font-normal">
                      {r.data}
                    </th>
                    <td data-label="Why">{r.why}</td>
                    <td data-label="Legal basis">{r.basis}</td>
                    <td data-label="Kept">{r.kept}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            We ask for nothing else: no date of birth, no home address, no payment details (the platform takes no payments). In this proof
            of concept data stays until you delete it; a production service would also delete applications twelve months after their
            season ends.
          </p>
        </Section>

        <Section id="cookies" title="Cookies">
          <p>
            Only one kind, and only when you sign in: the sign-in cookies from Supabase that keep you signed in. They are strictly
            necessary, so they need no banner, and they go when you sign out. Nothing else is stored in your browser.
          </p>
        </Section>

        <Section id="where" title="Where it is stored, and who processes it">
          <ul className="flex list-disc flex-col gap-2 pl-6">
            <li>
              <strong>Supabase</strong> stores the database and runs sign-in, in Frankfurt, Germany (EU). Each person can only reach their
              own rows.
            </li>
            <li>
              <strong>Vercel</strong> hosts the site. The pages that read your data run in Frankfurt; static pages come from the nearest
              point of its network.
            </li>
          </ul>
          <p>
            Both are US companies. Your data stays on servers in the EU, and both act only on our instructions, under data processing
            agreements that include the EU standard contractual clauses. Your data is not sold or shared with anyone else.
          </p>
        </Section>

        <Section id="rights" title="Your rights, and where to use them">
          <ul className="flex list-disc flex-col gap-2 pl-6">
            <li>
              <strong>See and take your data:</strong> all of it is on{" "}
              <Link href="/account" className={link}>
                My data
              </Link>
              , with a download as a file.
            </li>
            <li>
              <strong>Change your mind about news emails:</strong> on{" "}
              <Link href="/account#emails" className={link}>
                My data
              </Link>
              , at any time, as easily as you said yes.
            </li>
            <li>
              <strong>Delete everything:</strong> on{" "}
              <Link href="/account#delete" className={link}>
                My data
              </Link>
              . It is immediate, and removes your account, applications, consents and stall.
            </li>
            <li>
              <strong>Correct something:</strong> withdraw an application on{" "}
              <Link href="/trader" className={link}>
                My applications
              </Link>{" "}
              and send a new one, or write to us.
            </li>
            <li>
              <strong>Object, or ask us to limit what we do</strong> with your data: write to us.
            </li>
          </ul>
          <p>
            Write to us at{" "}
            <a href="mailto:privacy@example.com" className={link}>
              privacy@example.com
            </a>{" "}
            (a placeholder for this proof of concept). In the UK you can also complain to the{" "}
            <a href="https://ico.org.uk/make-a-complaint/" className={link}>
              Information Commissioner&apos;s Office
            </a>
            .
          </p>
        </Section>

        <p className="text-ink-muted">Last updated 28 November 2026.</p>
      </div>
    </>
  );
}
