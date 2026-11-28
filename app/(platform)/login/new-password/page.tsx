import type { Metadata } from "next";
import Link from "next/link";
import { AuthPanel } from "@/components/auth/auth-panel";
import { NewPasswordForm } from "@/components/auth/auth-forms";
import { PageIntro } from "@/components/page-intro";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false } };

// Reads the session cookie set by /auth/callback, so it renders per request.
export const instant = false;

/** /login/new-password: reached from the reset e-mail (via /auth/callback), already signed in. */
export default async function NewPasswordPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <>
        <PageIntro title="This link has expired">
          <p>Password links work once and only for an hour. Ask for a new one and use it straight away.</p>
        </PageIntro>
        <p>
          <Link href="/login/reset" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700">
            Ask for a new link
          </Link>
        </p>
      </>
    );
  }

  return (
    <>
      <PageIntro title="Choose a new password">
        <p>
          For the account <strong className="break-all">{user.email}</strong>.
        </p>
      </PageIntro>
      <div className="max-w-[30rem]">
        <AuthPanel>
          <NewPasswordForm />
        </AuthPanel>
      </div>
    </>
  );
}
