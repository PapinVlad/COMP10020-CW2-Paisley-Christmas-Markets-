import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { marketNameFromSlug, marketPaths } from "@/lib/site";

// The market slug is known at build time (generateStaticParams in the layout),
// so this page can read params directly without a <Suspense> boundary.
export default async function MarketHomePage({ params }: PageProps<"/[market]">) {
  const { market } = await params;
  const paths = marketPaths(market);

  return (
    <>
      <PageIntro title={marketNameFromSlug(market)}>
        <p>
          The market home page. From top to bottom it will have: a hero with the pixel-art
          Santa, about the market, the interactive map, opening hours, an FAQ preview and a
          band for traders (Iteration 1).
        </p>
      </PageIntro>
      <ul className="flex flex-wrap gap-4">
        <li>
          <Link href={paths.visit} className="font-semibold underline underline-offset-4">
            Plan your visit
          </Link>
        </li>
        <li>
          <Link href={paths.stalls} className="font-semibold underline underline-offset-4">
            Browse all stalls
          </Link>
        </li>
      </ul>
    </>
  );
}
