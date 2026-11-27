import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "Sign in" };

export default function Page() {
  return (
    <PageIntro title="Sign in">
      <p>Sign in, create an account or reset your password. Coming in Iteration 2.</p>
    </PageIntro>
  );
}
