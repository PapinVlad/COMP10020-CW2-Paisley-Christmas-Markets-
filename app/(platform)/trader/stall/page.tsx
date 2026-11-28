import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { CategoryChip } from "@/components/category-chip";
import { PageIntro } from "@/components/page-intro";
import { MyStallForm } from "@/components/trader/my-stall-form";
import { withNums } from "@/components/ui/num";
import { loginPath } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";
import { marketPaths } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";
import type { StallCategory } from "@/lib/theme/categories";

export const metadata: Metadata = { title: "My stall", robots: { index: false } };
export const instant = false;

type MyStall = {
  id: string;
  name: string;
  slug: string;
  category: StallCategory;
  description: string;
  products: string[];
  market: { slug: string; name: string };
  plot: { code: string };
};

/** /trader/stall: an approved trader keeps their stall's description and products up to date. */
export default async function MyStallPage() {
  const user = await getCurrentUser();
  if (!user) redirect(loginPath("/trader/stall"));
  await connection();
  const supabase = await createClient();
  const { data } = await supabase
    .from("stalls")
    .select("id, name, slug, category, description, products, market:markets(slug, name), plot:plots(code)")
    .eq("trader_id", user.id)
    .order("name");
  const stalls = (data ?? []) as unknown as MyStall[];

  return (
    <>
      <PageIntro title="My stall">
        <p>What visitors read about your stall. The name, category and plot come from your approved application; to change them, ask the organiser.</p>
      </PageIntro>

      {stalls.length === 0 ? (
        <div className="flex max-w-2xl flex-col gap-3">
          <p>You do not have a stall yet. Once the organiser approves one of your applications, it appears here.</p>
          <p>
            <Link href="/trader" className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700">
              See My applications
            </Link>
          </p>
        </div>
      ) : (
        <ul className="flex max-w-3xl flex-col gap-10">
          {stalls.map((s) => (
            <li key={s.id} className="px-frame m-1 flex flex-col gap-5 bg-snow-50 p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <h2 className="font-pixel text-2xl leading-tight">{s.name}</h2>
                  <p>
                    {withNums(`Plot ${s.plot.code}`)} at {s.market.name}
                  </p>
                </div>
                <CategoryChip category={s.category} />
              </div>
              <MyStallForm stallId={s.id} description={s.description} products={s.products} />
              <p>
                {/* no prefetch: a copy fetched before the save would show the old details */}
                <Link
                  href={marketPaths(s.market.slug).stall(s.slug)}
                  prefetch={false}
                  className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-wood-700"
                >
                  See your stall page as visitors do
                </Link>
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
