import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "Applications" };

export default function Page() {
  return (
    <PageIntro title="Applications">
      <p>Review, approve or reject plot applications. Coming in Iteration 4.</p>
    </PageIntro>
  );
}
