import { Suspense } from "react";
import { PageIntro } from "@/components/page-intro";

// Plot codes are request-time params under Cache Components: read them inside <Suspense>.
export default function ApplyPage({ params }: PageProps<"/[market]/apply/[plotCode]">) {
  return (
    <Suspense fallback={<PageIntro title="Loading plot…" />}>
      {params.then(({ plotCode }) => (
        <PageIntro title={`Apply for plot ${decodeURIComponent(plotCode)}`}>
          <p>The application form for this plot is coming in Iteration 3. Sign-in will be required.</p>
        </PageIntro>
      ))}
    </Suspense>
  );
}
