"use client";

import { usePathname } from "next/navigation";
import { NavList, type NavListProps } from "@/components/nav-list";

/**
 * Client component: it reads the current URL (usePathname) to mark the active
 * link with aria-current. The URL is request-time data, so the layout renders
 * this inside <Suspense> with a plain <NavList> as the fallback.
 */
export function MainNav(props: Omit<NavListProps, "pathname">) {
  const pathname = usePathname();
  return <NavList {...props} pathname={pathname} />;
}
