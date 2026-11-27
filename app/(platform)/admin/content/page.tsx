import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "Market content" };

export default function Page() {
  return (
    <PageIntro title="Market content">
      <p>Edit texts, dates, opening hours, FAQ and theme. Coming in Iteration 4.</p>
    </PageIntro>
  );
}
