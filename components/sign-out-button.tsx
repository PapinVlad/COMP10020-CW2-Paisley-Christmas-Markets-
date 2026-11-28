"use client";

import { usePathname } from "next/navigation";
import { signOut } from "@/lib/auth/actions";

/**
 * Signing out changes state, so it is a POST (a form with a Server Action),
 * never a link. It sends the current path so the visitor stays where they are.
 */
export function SignOutButton({ orientation = "row" }: { orientation?: "row" | "column" }) {
  const pathname = usePathname();
  return (
    <form action={signOut}>
      <input type="hidden" name="from" value={pathname} />
      <button
        type="submit"
        className={`inline-flex min-h-11 cursor-pointer items-center px-3 font-pixel whitespace-nowrap text-snow-50 underline-offset-4 hover:underline ${
          orientation === "column" ? "w-full text-xl" : "text-lg"
        }`}
      >
        Sign out
      </button>
    </form>
  );
}
