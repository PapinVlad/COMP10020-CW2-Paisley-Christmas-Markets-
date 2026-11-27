import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { Container, SiteMain } from "@/components/site-chrome";

// Shown for any unknown URL. The pixel-art "This stall hasn't been built yet"
// version is a Should for Iteration 5.
export default function NotFound() {
  return (
    <SiteMain>
      <Container>
      <PageIntro title="Page not found">
        <p>
          We could not find that page.{" "}
          <Link href="/" className="font-semibold underline underline-offset-4">
            Back to the market
          </Link>
          .
        </p>
      </PageIntro>
      </Container>
    </SiteMain>
  );
}
