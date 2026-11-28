import Link from "next/link";
import { isActivePath, type NavItem } from "@/lib/site";

export type NavListProps = {
  items: readonly NavItem[];
  label: string;
  /** Current path, or null when it is not known yet (static shell). */
  pathname: string | null;
  /** Row for header and footer bars; column for the mobile menu. */
  orientation?: "row" | "column";
};

/** Plain list of navigation links on a night surface; marks the current page with aria-current. */
export function NavList({ items, label, pathname, orientation = "row" }: NavListProps) {
  const column = orientation === "column";
  return (
    <nav aria-label={label}>
      <ul className={column ? "flex flex-col gap-1" : "flex flex-wrap gap-1"}>
        {items.map((item) => {
          const active = pathname !== null && isActivePath(pathname, item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center px-3 font-pixel whitespace-nowrap underline-offset-4 hover:underline ${
                  column ? "w-full text-xl" : "text-lg"
                } ${active ? "bg-snow-50 text-night-950" : "text-snow-50"}`}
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
