import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "My data" };

export default function Page() {
  return (
    <PageIntro title="My data">
      <p>View, export or delete your personal data and consents. Coming in Iteration 5.</p>
    </PageIntro>
  );
}
