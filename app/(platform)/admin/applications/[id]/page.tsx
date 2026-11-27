import { Suspense } from "react";
import { PageIntro } from "@/components/page-intro";

// Application ids are request-time params under Cache Components: read them inside <Suspense>.
export default function ApplicationPage({ params }: PageProps<"/admin/applications/[id]">) {
  return (
    <Suspense fallback={<PageIntro title="Loading application…" />}>
      {params.then(({ id }) => (
        <PageIntro title={`Application ${id}`}>
          <p>Full details, with approve and reject actions. Coming in Iteration 4.</p>
        </PageIntro>
      ))}
    </Suspense>
  );
}
