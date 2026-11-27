import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "Frequently asked questions" };

export default function Page() {
  return (
    <PageIntro title="Frequently asked questions">
      <p>Answers for visitors and traders. Coming in Iteration 1.</p>
    </PageIntro>
  );
}
