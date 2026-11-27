import type { ReactNode } from "react";

type PageSectionProps = {
  id: string;
  title: ReactNode;
  /** "split": heading on the left, content on the right from lg up (a fact sheet). */
  layout?: "stack" | "split";
  children: ReactNode;
};

/**
 * A titled part of an inner page, below a dark-timber rule. Headings are h2
 * (the page title is the h1), and the id makes the section linkable.
 */
export function PageSection({ id, title, layout = "stack", children }: PageSectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`mt-12 scroll-mt-4 border-t-4 border-wood-900 pt-8 ${
        layout === "split" ? "grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12" : ""
      }`}
    >
      <h2 id={`${id}-title`} className={`font-pixel text-3xl leading-tight text-balance ${layout === "stack" ? "mb-6" : ""}`}>
        {title}
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
