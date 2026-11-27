import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "Plan your visit" };

export default function Page() {
  return (
    <PageIntro title="Plan your visit">
      <p>Dates, opening hours by day, address, transport and accessibility. Coming in Iteration 1.</p>
    </PageIntro>
  );
}
