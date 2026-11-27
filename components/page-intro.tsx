import type { ReactNode } from "react";

type PageIntroProps = {
  title: string;
  children?: ReactNode;
};

/** Heading block used at the top of every page. */
export function PageIntro({ title, children }: PageIntroProps) {
  return (
    <header className="mb-6">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
      {children ? (
        <div className="mt-3 max-w-prose text-lg text-ink-muted">{children}</div>
      ) : null}
    </header>
  );
}
