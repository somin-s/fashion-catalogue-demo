import Link from "next/link";
import FilterSidebar from "@/components/shop/FilterSidebar";
import ProductCard from "@/components/shop/ProductCard";
import SearchInput from "@/components/shop/SearchInput";
import { ollamaUp } from "@/lib/ai/client";
import { parseQuery, parseRationale, scoreProducts } from "@/lib/ai/search";
import { getCategories, getProducts } from "@/lib/data/products";
import { filterProducts } from "@/lib/data/search";
import type { Product } from "@/lib/utils/types";

interface ShopPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

interface NLBlock {
  query: string;
  rationale: string;
  results: { product: Product; matchedCriteria: string[] }[];
  fallback?: string;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const sp = await searchParams;
  const products = await getProducts();
  const categories = await getCategories();

  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  // ── Branch A: natural-language search ──────────────────────────────
  let nl: NLBlock | null = null;
  if (q) {
    if (!(await ollamaUp())) {
      nl = {
        query: q,
        rationale: "",
        results: [],
        fallback:
          "The stylist is offline — start Ollama (`ollama serve`) and re-run the search.",
      };
    } else {
      try {
        const parsed = await parseQuery(q);
        const scored = scoreProducts(products, parsed, 12);
        nl = {
          query: q,
          rationale: parseRationale(parsed),
          results: scored.map((s) => ({
            product: s.product,
            matchedCriteria: s.matchedCriteria,
          })),
        };
      } catch (err) {
        nl = {
          query: q,
          rationale: "",
          results: [],
          fallback: `Couldn't read that one — ${err instanceof Error ? err.message : "parser error"}. Try again or use the filters.`,
        };
      }
    }
  }

  // ── Branch B: conventional filtering (only when no NL query) ───────
  const filtered = q
    ? products
    : filterProducts(products, {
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
          <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            {nl ? "Stylist · search" : "Shop"}
          </p>
          <h1 className="mt-2 font-display text-5xl italic tracking-tight">
            {nl ? <>&ldquo;{nl.query}&rdquo;</> : "All pieces"}
          </h1>
        </div>
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {nl
            ? `${nl.results.length} ${nl.results.length === 1 ? "match" : "matches"}`
            : `${filtered.length} of ${products.length}`}
        </p>
      </div>

      {/* Parse-rationale banner — only when NL search ran */}
      {nl && (nl.rationale || nl.fallback) && (
        <div className="mt-6 border-l-2 border-accent bg-accent/5 px-5 py-4">
          {nl.rationale && (
            <p className="text-sm italic leading-relaxed text-foreground">
              <span className="text-[10px] uppercase not-italic tracking-[0.25em] text-accent">
                Stylist
              </span>
              <span className="mx-2 text-muted-foreground/40">·</span>
              {nl.rationale}
            </p>
          )}
          {nl.fallback && (
            <p className="text-sm text-muted-foreground">{nl.fallback}</p>
          )}
        </div>
      )}

      {/* Category chips + search input (only when not in NL mode, to keep header tight) */}
      {!nl && (
        <>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              href="/shop"
              className="rounded-full border border-foreground bg-foreground px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-background"
            >
              All
            </Link>
            {categories.map((c) => (
              <Link
                key={c.slug}
                href={`/shop/${c.slug}`}
                className="rounded-full border border-border bg-card px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-foreground hover:border-foreground"
              >
                {c.label}
              </Link>
            ))}
          </div>
        </>
      )}

      {nl && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <SearchInput initialValue={nl.query} variant="header" />
          <Link
            href="/shop"
            className="text-[11px] uppercase tracking-[0.25em] text-muted-foreground hover:text-foreground"
          >
            ← Clear search
          </Link>
        </div>
      )}

      <div
        className={
          nl
            ? "mt-12"
            : "mt-12 grid gap-10 lg:grid-cols-[200px_1fr]"
        }
      >
        {!nl && <FilterSidebar />}
        <div>
          {nl ? (
            nl.results.length === 0 ? (
              <p className="py-20 text-center text-sm text-muted-foreground">
                Nothing in the season fits that brief — try fewer constraints, or
                describe the occasion instead.
              </p>
            ) : (
              <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
                {nl.results.map(({ product, matchedCriteria }) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    matchedCriteria={matchedCriteria}
                  />
                ))}
              </div>
            )
          ) : filtered.length === 0 ? (
            <p className="py-20 text-center text-sm text-muted-foreground">
              Nothing matches those filters. Try removing one.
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
