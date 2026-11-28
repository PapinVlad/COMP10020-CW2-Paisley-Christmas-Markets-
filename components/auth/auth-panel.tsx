import Link from "next/link";
import type { ReactNode } from "react";

type Tab = { href: string; label: string; current: boolean };

/**
 * The framed board the account forms sit on, under a striped canopy like a
 * stall card. Optional tabs on top switch between sign-in and sign-up: they
 * are links (each mode has its own URL and works without JavaScript), so they
 * use aria-current rather than the ARIA tab pattern.
 */
export function AuthPanel({ tabs, children }: { tabs?: Tab[]; children: ReactNode }) {
  return (
    <div className="px-frame m-1 flex flex-col bg-snow-50">
      <div aria-hidden="true" className="canopy-stripes h-3" />
      {tabs ? (
        <nav aria-label="Sign in or create an account">
          <ul className="grid grid-cols-2 border-b-2 border-night-600">
            {tabs.map((t) => (
              <li key={t.href} className="flex">
                <Link
                  href={t.href}
                  aria-current={t.current ? "page" : undefined}
                  className={`flex min-h-12 w-full items-center justify-center px-3 text-center font-pixel text-lg ${
                    t.current ? "on-night bg-night-800 text-snow-50" : "bg-snow-200 text-night-950 underline-offset-4 hover:underline"
                  }`}
                >
                  {t.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
      <div className="p-5 sm:p-7">{children}</div>
    </div>
  );
}
