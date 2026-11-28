import type { ReactNode } from "react";

type PageIntroProps = {
  /** A string, or withNums(...) when it holds a plot code or figures (see components/ui/num). */
  title: ReactNode;
  children?: ReactNode;
};

/** Heading block used at the top of every page. */
export function PageIntro({ title, children }: PageIntroProps) {
  return (
    <header className="mb-6">
      <h1 className="font-pixel text-3xl leading-tight text-balance sm:text-4xl">{title}</h1>
      {children ? (
        <div className="mt-3 max-w-prose text-lg text-ink-muted">{children}</div>
      ) : null}
    </header>
  );
}
