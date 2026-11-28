"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string; exact?: boolean };

/**
 * A row of section links on a light surface, the current one marked with
 * aria-current and a night-blue tab. Used for the admin area and for the
 * sections of the content editor.
 */
export function SubNav({ items, label }: { items: Item[]; label: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-2 border-b-2 border-night-600">
        {items.map((item) => {
          const path = item.href.split("?")[0];
          const current = item.exact ? pathname === path : pathname === path || pathname.startsWith(`${path}/`);
          return (
            <li key={item.href} className="flex">
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={`flex min-h-11 items-center px-4 font-pixel text-lg ${
                  current ? "on-night bg-night-800 text-snow-50" : "bg-snow-200 text-night-950 underline-offset-4 hover:underline"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
