import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { PageIntro } from "@/components/page-intro";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Accessibility statement",
  description: "How accessible this site is, how it was tested, what is not yet right, and how to tell us.",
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

/** /accessibility: the accessibility statement. Every claim is something the tests or the code show. */
export default function AccessibilityPage() {
  return (
    <>
      <PageIntro title="Accessibility statement">
        <p>
          {site.name} aims to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA, for everyone who visits a market,
          applies for a plot or runs one. This statement says what we did, how we checked it, and what is not right yet.
        </p>
      </PageIntro>

      <div className="flex max-w-3xl flex-col gap-10 [&_li]:text-pretty [&_p]:max-w-prose">
        <Section id="works" title="What you can expect">
          <ul className="flex list-disc flex-col gap-2 pl-6">
            <li>Everything works with a keyboard alone, with a visible focus outline on every link, button and field.</li>
            <li>
              The pixel map is made of real buttons, each named in full (for example &ldquo;Plot A1: drinks, Hans&rsquo;s Glühwein
              Hütte&rdquo;). The same stalls are always available as a plain list, and every practical fact (dates, hours, getting there)
              is on ordinary pages, so nobody has to use the map.
            </li>
            <li>Text and controls meet AA contrast. A market can change its colours only if every pair still does.</li>
            <li>Body text is 18px and fields are at least 16px; the page can be zoomed and reflows down to 320px wide.</li>
            <li>
              Moving decoration (snow, string lights, walking visitors) never starts if your device asks for reduced motion, and a Pause
              animations button at the foot of every page stops it everywhere, remembered between visits.
            </li>
            <li>Form errors are written next to the field they belong to, and focus moves to the first one. Nothing relies on colour alone.</li>
            <li>The market pages can be read without JavaScript.</li>
          </ul>
        </Section>

        <Section id="tested" title="How we checked">
          <ul className="flex list-disc flex-col gap-2 pl-6">
            <li>An automated accessibility check (axe-core, WCAG 2.0–2.2 A and AA) runs in every end-to-end test, at desktop and phone widths.</li>
            <li>Lighthouse accessibility scored 100 on the market, stall, visit, FAQ, traders, sign-in, application and privacy pages.</li>
            <li>Keyboard paths are tested: the map and its dialogs, the menu, forms, and returning focus after a dialog closes.</li>
            <li>Design reviews against WCAG 2.2 AA on every screen, with the issues they found fixed.</li>
          </ul>
        </Section>

        <Section id="known" title="What is not right yet">
          <ul className="flex list-disc flex-col gap-2 pl-6">
            <li>The map is one Tab stop per plot, so moving past it with a keyboard takes many presses; the list view and the Stalls page are quicker.</li>
            <li>The map scrolls sideways a little on small phones.</li>
            <li>Headings use a pixel typeface. We keep it at 18px or larger and set every figure and plot code in the plain typeface, but some people may still find it harder to read.</li>
            <li>We have not yet tested with screen reader users on their own devices; automated checks cannot replace that.</li>
          </ul>
        </Section>

        <Section id="tell-us" title="Tell us">
          <p>
            If something is hard to use, write to{" "}
            <a href="mailto:access@example.com" className={link}>
              access@example.com
            </a>{" "}
            (a placeholder for this proof of concept) and say which page and what happened. Our{" "}
            <Link href="/privacy" className={link}>
              privacy policy
            </Link>{" "}
            explains what we do with your message.
          </p>
        </Section>

        <p className="text-ink-muted">Prepared 28 November 2026.</p>
      </div>
    </>
  );
}
