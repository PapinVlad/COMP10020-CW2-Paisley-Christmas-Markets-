import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "What's on" };

export default function Page() {
  return (
    <PageIntro title="What's on">
      <p>Music, workshops and Santa’s visits. Planned for Iteration 5 (Should).</p>
    </PageIntro>
  );
}
