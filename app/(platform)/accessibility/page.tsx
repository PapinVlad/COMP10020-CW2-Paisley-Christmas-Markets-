import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "Accessibility statement" };

export default function Page() {
  return (
    <PageIntro title="Accessibility statement">
      <p>How this site meets WCAG 2.2 AA and how to report a problem. Planned for Iteration 5 (Should).</p>
    </PageIntro>
  );
}
