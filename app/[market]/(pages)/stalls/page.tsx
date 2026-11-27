import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "Stalls" };

export default function Page() {
  return (
    <PageIntro title="Stalls">
      <p>Every stall at this market: map or list, filter by category, search. Coming in Iteration 1.</p>
    </PageIntro>
  );
}
