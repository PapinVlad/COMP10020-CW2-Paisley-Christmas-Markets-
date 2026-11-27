import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FaqList } from "@/components/faq-list";
import { PageIntro } from "@/components/page-intro";
import { PageSection } from "@/components/page-section";
import { getMarketBySlug, getMarketFaqs } from "@/lib/data";
import { faqsByAudience } from "@/lib/markets/faqs";
import { marketPaths } from "@/lib/site";

/*
 * Every market's copy of this page is prerendered in full (generateStaticParams in
 * the market layout), so it reads params directly and may block a navigation
 * rather than stream behind a Suspense boundary, which would hide the content
 * from visitors without JavaScript. See DECISIONS.md ("instant").
 */
export const instant = false;

export const metadata: Metadata = { title: "Frequently asked questions" };

/** The full FAQ, grouped by audience: visitors first, then traders. */
export default async function FaqPage({ params }: PageProps<"/[market]/faq">) {
  const { market: slug } = await params;
  const market = await getMarketBySlug(slug);
  if (!market) notFound();
  const groups = faqsByAudience(await getMarketFaqs(market));
  const paths = marketPaths(slug);

  return (
    <>
      <PageIntro title="Frequently asked questions">
        <p>Answers for visitors and for traders at {market.name}. Open a question to read its answer.</p>
      </PageIntro>

      {groups.length > 1 ? (
        <nav aria-label="On this page">
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {groups.map((g) => (
              <li key={g.audience}>
                <a href={`#${g.audience}s`} className="inline-flex min-h-11 items-center underline underline-offset-4">
                  {g.title} ({g.faqs.length})
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      {groups.length ? (
        groups.map((g) => (
          <PageSection key={g.audience} id={`${g.audience}s`} title={g.title}>
            <FaqList faqs={g.faqs} />
            <p className="mt-6">
              {g.audience === "visitor" ? (
                <Link href={paths.visit} className="underline underline-offset-4">
                  Opening hours, getting here and accessibility
                </Link>
              ) : (
                <Link href={paths.traders} className="underline underline-offset-4">
                  Plots, fees and how to apply
                </Link>
              )}
            </p>
          </PageSection>
        ))
      ) : (
        <p>No questions have been added yet.</p>
      )}
    </>
  );
}
