import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentShell } from "@/components/admin/content-shell";
import { FaqForm } from "@/components/admin/content-forms";
import { FocusOnArrival } from "@/components/focus-on-arrival";
import { ConfirmSubmit } from "@/components/ui/confirm-submit";
import { deleteFaq } from "@/lib/admin/actions";
import { getMarketFaqs, resolveEditedMarket } from "@/lib/admin/server";
import { requireAdmin } from "@/lib/auth/session";
import type { FaqRow } from "@/lib/data/schemas";

export const metadata: Metadata = { title: "Market content: FAQ", robots: { index: false } };
export const instant = false;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? null;

/** /admin/content/faq: questions for visitors and traders; edit, add, delete. */
export default async function ContentFaqPage({ searchParams }: PageProps<"/admin/content/faq">) {
  await requireAdmin("/admin/content/faq");
  const sp = await searchParams;
  const { markets, market } = await resolveEditedMarket(one(sp.market));
  if (!market) notFound();
  const faqs = await getMarketFaqs(market.id);
  const groups: { id: string; title: string; items: FaqRow[] }[] = [
    { id: "visitor", title: "For visitors", items: faqs.filter((f) => f.audience === "visitor") },
    { id: "trader", title: "For traders", items: faqs.filter((f) => f.audience === "trader") },
  ];

  return (
    <ContentShell markets={markets} market={market} section="FAQ">
      {one(sp.deleted) === "1" ? (
        <FocusOnArrival role="status" className="px-frame m-1 mb-8 max-w-3xl bg-snow-200 p-4 [--frame:var(--fir-500)]">
          <p>The question is deleted.</p>
        </FocusOnArrival>
      ) : null}
      <div className="flex max-w-3xl flex-col gap-12">
        {groups.map((g) => (
          <section key={g.id} aria-labelledby={`faq-${g.id}`} className="flex flex-col gap-4">
            <h2 id={`faq-${g.id}`} className="font-pixel text-2xl leading-tight">
              {g.title} ({g.items.length})
            </h2>
            {g.items.length === 0 ? <p className="text-ink-muted">No questions yet.</p> : null}
            <ul className="flex flex-col gap-3">
              {g.items.map((f) => (
                <li key={f.id}>
                  <details className="px-frame m-1 bg-snow-50">
                    <summary className="flex min-h-11 cursor-pointer items-center gap-3 p-4 font-bold">
                      <span className="flex-1">{f.question}</span>
                      {f.featured ? <span className="bg-gold-200 px-2 py-0.5 text-base font-normal">On the home page</span> : null}
                    </summary>
                    <div className="flex flex-col gap-6 border-t-2 border-snow-200 p-4">
                      <FaqForm key={f.id} slug={market.slug} faq={f} />
                      <form action={deleteFaq.bind(null, market.slug)} className="border-t-2 border-snow-200 pt-4">
                        <input type="hidden" name="id" value={f.id} />
                        <ConfirmSubmit
                          label="Delete this question"
                          question={`Delete “${f.question}”? It disappears from the public FAQ.`}
                          confirmLabel="Yes, delete"
                        />
                      </form>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section aria-labelledby="faq-add" className="flex flex-col gap-4 border-t-4 border-gold-500 pt-6">
          <h2 id="faq-add" className="font-pixel text-2xl leading-tight">
            Add a question
          </h2>
          {/* A stable key keeps the "added" message; React clears the fields after a successful save. */}
          <FaqForm key={`add-${market.slug}`} slug={market.slug} faq={null} />
        </section>
      </div>
    </ContentShell>
  );
}
