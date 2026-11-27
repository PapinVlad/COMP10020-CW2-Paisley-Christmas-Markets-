import Link from "next/link";
import { marketPaths } from "@/lib/site";

/** One "Claim plot A3" link per free plot: the list's mirror of the free plots on the map. */
export function FreePlotLinks({ codes, marketSlug }: { codes: string[]; marketSlug: string }) {
  const paths = marketPaths(marketSlug);
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Free plots">
      {codes.map((code) => (
        <li key={code}>
          <Link href={paths.apply(code)} className="inline-flex min-h-11 items-center underline underline-offset-4">
            Claim plot {code}
          </Link>
        </li>
      ))}
    </ul>
  );
}
