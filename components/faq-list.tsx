import type { Faq } from "@/lib/data/types";

/**
 * Questions as native <details> accordions: keyboard and screen-reader
 * behaviour comes from the browser, and every answer is in the HTML (and in
 * the browser's find-in-page) even when closed.
 */
export function FaqList({ faqs }: { faqs: Faq[] }) {
  return (
    <div className="flex max-w-3xl flex-col gap-3">
      {faqs.map((f) => (
        <details key={f.id} className="faq-item px-frame m-1 bg-snow-50">
          <summary className="flex min-h-11 cursor-pointer items-center gap-3 px-4 py-3 font-pixel text-lg">{f.question}</summary>
          <p className="max-w-prose px-4 pb-4">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}
