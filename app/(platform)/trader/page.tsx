import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "My applications" };

export default function Page() {
  return (
    <PageIntro title="My applications">
      <p>Your plot applications across markets, with their status. Coming in Iteration 3.</p>
    </PageIntro>
  );
}
