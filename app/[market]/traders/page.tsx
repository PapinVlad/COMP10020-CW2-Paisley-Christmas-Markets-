import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "For traders" };

export default function Page() {
  return (
    <PageIntro title="For traders">
      <p>Why trade here, plot types, rules and how to apply in three steps. Coming in Iteration 1.</p>
    </PageIntro>
  );
}
