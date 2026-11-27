import { CategoryChip } from "@/components/category-chip";
import { ButtonLink } from "@/components/ui/button";
import { categoryStyle, type StallCategory } from "@/lib/theme/categories";

type StallCardProps = {
  name: string;
  plotCode: string;
  category: StallCategory;
  description: string;
  products: string[];
  href: string;
};

/** An occupied plot: what the stall sells. Used in the stall directory's list view and the styleguide. */
export function StallCard({ name, plotCode, category, description, products, href }: StallCardProps) {
  const style = categoryStyle[category];

  return (
    <article className="px-frame m-1 flex w-full flex-col bg-snow-50">
      <div aria-hidden="true" className="canopy-stripes h-3" style={{ ["--stripe" as string]: `var(--${style.roof})` }} />
      <div className="flex flex-col gap-4 p-5">
        <div className="flex items-start gap-4">
          <span aria-hidden="true" className="hut-sprite" data-category={category} />
          <div className="flex min-w-0 flex-col gap-2">
            <h3 className="font-pixel text-2xl leading-tight text-balance">{name}</h3>
            <p className="flex flex-wrap items-center gap-2 text-base">
              <CategoryChip category={category} />
              <span className="text-wood-700">Plot {plotCode}</span>
            </p>
          </div>
        </div>
        <p className="max-w-prose">{description}</p>
        <div>
          <h4 className="font-pixel text-lg">On the counter</h4>
          <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
            {products.map((product) => (
              <li key={product} className="flex items-center gap-2">
                <span aria-hidden="true" className="inline-block size-2 bg-gold-500" />
                {product}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <ButtonLink href={href} variant="plank">
            See {name}
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}

type FreePlotCardProps = {
  plotCode: string;
  href: string;
};

/** A free plot: the invitation to traders. */
export function FreePlotCard({ plotCode, href }: FreePlotCardProps) {
  return (
    <article className="m-1 flex flex-col gap-4 border-4 border-dashed border-frost-400 bg-snow-200 p-5">
      <h3 className="font-pixel text-2xl leading-tight">Plot {plotCode} is free</h3>
      <p className="max-w-prose">Not taken yet. Are you a trader? Claim this spot for the season.</p>
      <div>
        <ButtonLink href={href}>Claim plot {plotCode}</ButtonLink>
      </div>
    </article>
  );
}
