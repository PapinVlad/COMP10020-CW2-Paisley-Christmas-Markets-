import type { Metadata } from "next";
import Link from "next/link";
import { AuthPanel } from "@/components/auth/auth-panel";
import { ResetRequestForm } from "@/components/auth/auth-forms";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false } };

/** /login/reset: ask for a link to choose a new password. */
export default function ResetPage() {
  return (
    <>
      <PageIntro title="Reset your password">
        <p>Enter the email address of your account and we will send you a link to choose a new password.</p>
      </PageIntro>
      <div className="max-w-[30rem]">
        <AuthPanel>
          <ResetRequestForm />
        </AuthPanel>
        <p className="mt-6">
          <Link href="/login" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700">
            Back to sign in
          </Link>
        </p>
      </div>
    </>
  );
}
