import { Suspense } from "react";
import { PageIntro } from "@/components/page-intro";

// Stall slugs are not known at build time, so params are request-time data:
// under Cache Components they must be read inside <Suspense>.
export default function StallPage({ params }: PageProps<"/[market]/stalls/[slug]">) {
  return (
    <Suspense fallback={<PageIntro title="Loading stall…" />}>
      {params.then(({ slug }) => (
        <PageIntro title={`Stall: ${slug}`}>
          <p>What this stall sells, a photo and where to find it on the map. Planned for Iteration 5 (Should).</p>
        </PageIntro>
      ))}
    </Suspense>
  );
}
