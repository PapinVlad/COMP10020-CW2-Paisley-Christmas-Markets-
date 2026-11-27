import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "Privacy policy" };

export default function Page() {
  return (
    <PageIntro title="Privacy policy">
      <p>What data we collect, why, where it is stored and for how long. Coming in Iteration 5.</p>
    </PageIntro>
  );
}
