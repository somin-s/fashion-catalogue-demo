import { notFound } from "next/navigation";
import Link from "next/link";
import FilterSidebar from "@/components/shop/FilterSidebar";
import ProductCard from "@/components/shop/ProductCard";
import { getCategories, getProductsByCategory } from "@/lib/data/products";
import { filterProducts } from "@/lib/data/search";

interface CategoryPageProps {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const { category } = await params;
  const sp = await searchParams;
  const categories = await getCategories();
  const cat = categories.find((c) => c.slug === category);
  if (!cat) notFound();

  const all = await getProductsByCategory(category);
  const filtered = filterProducts(all, {
    size:        typeof sp.size === "string" ? sp.size : undefined,
    priceBucket: typeof sp.price === "string" ? sp.price : undefined,
    fabric:      typeof sp.fabric === "string" ? sp.fabric : undefined,
    colour:      typeof sp.colour === "string" ? sp.colour : undefined,
    inStock:     sp.inStock === "true",
  });

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">Shop</p>
          <h1 className="mt-2 font-display text-5xl italic tracking-tight">{cat.label}</h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">{cat.blurb}</p>
        </div>
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {filtered.length} of {all.length}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          href="/shop"
          className="rounded-full border border-border bg-card px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-foreground hover:border-foreground"
        >
          All
        </Link>
        {categories.map((c) => (
          <Link
            key={c.slug}
            href={`/shop/${c.slug}`}
            className={`rounded-full border px-3 py-1 text-[11px] uppercase tracking-[0.2em] transition ${
              c.slug === category
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-card text-foreground hover:border-foreground"
            }`}
          >
            {c.label}
          </Link>
        ))}
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[200px_1fr]">
        <FilterSidebar />
        <div>
          {filtered.length === 0 ? (
            <p className="py-20 text-center text-sm text-muted-foreground">
              Nothing in this category matches those filters.
            </p>
          ) : (
            <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
