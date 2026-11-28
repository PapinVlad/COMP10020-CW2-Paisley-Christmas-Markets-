import { SubNav } from "@/components/admin/sub-nav";
import { requireAdmin } from "@/lib/auth/session";

// Reads the session on every request (role check), so it may block a navigation.
export const instant = false;

/**
 * The admin area: organisers only. The role is checked here (so the
 * sub-navigation is never shown to anyone else), again in every page and every
 * Server Action, and the database enforces it with RLS.
 */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return (
    <div className="flex flex-col gap-8">
      <SubNav
        label="Admin"
        items={[
          { href: "/admin", label: "Overview", exact: true },
          { href: "/admin/applications", label: "Applications" },
          { href: "/admin/content", label: "Content" },
        ]}
      />
      <div>{children}</div>
    </div>
  );
}
