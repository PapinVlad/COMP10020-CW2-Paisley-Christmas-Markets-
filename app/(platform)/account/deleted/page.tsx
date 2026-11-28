import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { ButtonLink } from "@/components/ui/button";
import { getDefaultMarketSlug } from "@/lib/markets/slug";

export const metadata: Metadata = { title: "Account deleted", robots: { index: false } };

/** Where deleting an account ends. Static: there is no account left to read. */
export default function AccountDeletedPage() {
  return (
    <>
      <PageIntro title="Your account is deleted">
        <p>
          Your account, your applications, your consents and any stall of yours are gone from our database, and you are signed out.
          Thank you for trying the market.
        </p>
      </PageIntro>
      <ButtonLink href={`/${getDefaultMarketSlug()}`}>Back to the market</ButtonLink>
    </>
  );
}
