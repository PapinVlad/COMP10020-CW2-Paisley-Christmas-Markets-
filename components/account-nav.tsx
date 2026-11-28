import { Suspense } from "react";
import { MainNav } from "@/components/main-nav";
import { NavList } from "@/components/nav-list";
import { SignOutButton } from "@/components/sign-out-button";
import { getCurrentUser } from "@/lib/auth/session";
import type { Role } from "@/lib/auth/redirect";
import type { NavItem } from "@/lib/site";

type Orientation = "row" | "column";

const signedOut: NavItem[] = [{ href: "/login", label: "Sign in" }];

/**
 * The links a signed-in person gets, by role. On market pages ("compact")
 * only their own area; on shared pages ("full") also My data.
 * Nobody is offered a page their role cannot use.
 */
export function accountLinks(role: Role | null, variant: "full" | "compact"): NavItem[] {
  if (!role) return signedOut;
  const home = role === "admin" ? { href: "/admin", label: "Admin" } : { href: "/trader", label: "My applications" };
  return variant === "full" ? [home, { href: "/account", label: "My data" }] : [home];
}

/**
 * The account end of the header: "Sign in", or the person's own pages and
 * "Sign out". It reads the session cookie, so it is a small dynamic hole in an
 * otherwise static page: the prerendered HTML carries "Sign in" (the fallback),
 * and the signed-in version streams in for signed-in visitors.
 */
export function AccountNav({ orientation = "row", variant = "compact" }: { orientation?: Orientation; variant?: "full" | "compact" }) {
  return (
    <Suspense fallback={<NavList items={signedOut} label="Account" pathname={null} orientation={orientation} />}>
      <AccountNavContent orientation={orientation} variant={variant} />
    </Suspense>
  );
}

async function AccountNavContent({ orientation, variant }: { orientation: Orientation; variant: "full" | "compact" }) {
  const user = await getCurrentUser();
  const items = accountLinks(user?.role ?? null, variant);
  return (
    <div className={orientation === "column" ? "flex flex-col gap-1" : "flex items-center gap-1"}>
      {/* MainNav marks the current page (aria-current) */}
      <MainNav items={items} label="Account" orientation={orientation} />
      {user ? <SignOutButton orientation={orientation} /> : null}
    </div>
  );
}
