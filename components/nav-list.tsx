import Link from "next/link";
import { isActivePath, type NavItem } from "@/lib/site";

export type NavListProps = {
  items: readonly NavItem[];
  label: string;
  /** Current path, or null when it is not known yet (static shell). */
  pathname: string | null;
};

/** Plain list of navigation links; marks the current page with aria-current. */
export function NavList({ items, label, pathname }: NavListProps) {
  return (
    <nav aria-label={label}>
      <ul className="flex flex-wrap gap-1">
        {items.map((item) => {
          const active = pathname !== null && isActivePath(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded px-3 text-base underline-offset-4 hover:underline ${
                  active ? "bg-snow font-semibold text-night" : "text-snow"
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
