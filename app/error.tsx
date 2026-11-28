"use client";

import Link from "next/link";
import { useEffect } from "react";
import { PageIntro } from "@/components/page-intro";
import { Button } from "@/components/ui/button";

/**
 * Error state for any page: something on our side failed (the database did not
 * answer, a bug). It says so plainly, offers to try again, and a way back.
 * The technical detail goes to the console and the server log, not the page.
 */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
      <PageIntro title="Something went wrong">
        <p>This page could not be loaded just now. It is our fault, not yours. Try again in a moment.</p>
        {error.digest ? <p className="text-base">Reference for the organiser: {error.digest}</p> : null}
      </PageIntro>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button onClick={() => reset()}>Try again</Button>
        <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">
          Back to the market
        </Link>
      </div>
    </main>
  );
}
