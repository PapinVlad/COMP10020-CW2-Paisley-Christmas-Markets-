import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";

export const metadata: Metadata = { title: "Admin overview" };

export default function Page() {
  return (
    <PageIntro title="Admin overview">
      <p>Pending applications and free plots at a glance. Coming in Iteration 4.</p>
    </PageIntro>
  );
}
