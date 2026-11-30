import demoAccounts from "@/lib/auth/demo-accounts.json";

/*
 * The two shared demo accounts (organiser and trader). Everyone trying the site
 * signs in with the same details, so nobody may delete them or change their
 * password. The server actions check this; the UI only explains it.
 */

const DEMO_EMAILS = new Set(demoAccounts.map((a) => a.email.toLowerCase()));

export function isDemoAccount(email: string | null | undefined): boolean {
  return !!email && DEMO_EMAILS.has(email.trim().toLowerCase());
}

export const DEMO_PASSWORD_MESSAGE =
  "This is a shared demo account, so its password cannot be changed. Create your own account to try this.";
