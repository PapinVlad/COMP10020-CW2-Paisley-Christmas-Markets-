import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "My stall" };

export default function Page() {
  return (
    <PageIntro title="My stall">
      <p>Edit your stall’s description and products. Planned for Iteration 5 (Should).</p>
    </PageIntro>
  );
}
