import { notFound } from "next/navigation";
import Link from "next/link";
import { getProduct, getProducts } from "@/lib/data/products";
import SafeImage from "@/components/ui/SafeImage";
import ProductCard from "@/components/shop/ProductCard";
import PdpActions from "@/components/shop/PdpActions";
import StreamingReviewSummary from "@/components/shop/StreamingReviewSummary";
import CompleteTheLook from "@/components/shop/CompleteTheLook";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const all = await getProducts();
  const pairs = product.pairsWith
    .map((id) => all.find((p) => p.id === id || p.slug === id))
    .filter(<T,>(p: T | undefined): p is T => Boolean(p))
    .slice(0, 4);

  const [hero, ...rest] = product.images;
  const review = product.reviewSummary;

  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <Link
        href={`/shop/${product.category}`}
        className="text-xs uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground"
      >
        ← {product.category}
      </Link>

      <div className="mt-6 grid gap-12 lg:grid-cols-[1.4fr_1fr]">
        {/* Gallery */}
        <div className="space-y-2">
          <div className="relative aspect-[4/5] w-full overflow-hidden bg-secondary">
            {hero && (
              <SafeImage
                src={hero}
                alt={`${product.title} · hero`}
                fill
                sizes="(min-width: 1024px) 56vw, 100vw"
                className="object-cover"
                priority
              />
            )}
            {!product.inStock && (
              <span className="absolute left-4 top-4 z-10 rounded-sm bg-background/90 px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-foreground">
                Sold out
              </span>
            )}
          </div>
          {rest.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {rest.map((src, i) => (
                <div
                  key={src}
                  className="relative aspect-[4/5] w-full overflow-hidden bg-secondary"
                >
                  <SafeImage
                    src={src}
                    alt={`${product.title} · view ${i + 2}`}
                    fill
                    sizes="(min-width: 1024px) 18vw, 33vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right rail */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            {product.subcategory ?? product.category}
          </p>
          <h1 className="mt-2 font-display text-4xl italic tracking-tight sm:text-5xl">
            {product.title}
          </h1>
          <p className="mt-3 text-lg text-foreground">{product.priceDisplay}</p>

          {review && (
            <div className="mt-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="font-display text-base text-foreground">
                {review.rating.toFixed(1)}
              </span>
              <span aria-hidden="true">·</span>
              <span>{review.count} reviews</span>
              <span aria-hidden="true">·</span>
              <Link href="#reviews" className="hover:text-foreground">
                Read summary
              </Link>
            </div>
          )}

          <p className="mt-8 text-sm leading-relaxed text-foreground/85">
            {product.description}
          </p>

          <div className="mt-10">
            <PdpActions product={product} catalog={all} />
          </div>

          <div className="mt-12 space-y-6 border-t border-border pt-8">
            <div>
              <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
                Fabric
              </p>
              <p className="mt-2 text-sm">{product.fabric.composition}</p>
              {product.fabric.careNotes.length > 0 && (
                <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
                  {product.fabric.careNotes.map((n) => (
                    <li key={n}>· {n}</li>
                  ))}
                </ul>
              )}
            </div>

            {product.features.length > 0 && (
              <div>
                <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
                  Details
                </p>
                <ul className="mt-2 space-y-1 text-sm">
                  {product.features.map((f) => (
                    <li key={f}>· {f}</li>
                  ))}
                </ul>
              </div>
            )}

            {product.modelInfo && (
              <p className="text-xs italic text-muted-foreground">
                Model is {product.modelInfo.height}, wearing size {product.modelInfo.sizeWorn}.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Review summary */}
      {review && (
        <section id="reviews" className="mt-24 border-t border-border pt-16">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
                What customers say
              </p>
              <h2 className="mt-2 font-display text-3xl italic tracking-tight">
                {review.rating.toFixed(1)} / 5
                <span className="ml-3 text-sm not-italic text-muted-foreground">
                  · {review.count} reviews
                </span>
              </h2>
            </div>
          </div>

          <StreamingReviewSummary slug={product.slug} />

          <div className="mt-8 grid gap-8 sm:grid-cols-2">
            {review.praised.length > 0 && (
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  Praised
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {review.praised.map((p) => (
                    <span
                      key={p}
                      className="rounded-sm border border-accent/40 bg-accent/5 px-2.5 py-1 text-xs text-foreground"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {review.criticised.length > 0 && (
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                  Gives pause
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {review.criticised.map((c) => (
                    <span
                      key={c}
                      className="rounded-sm border border-border bg-card px-2.5 py-1 text-xs text-muted-foreground"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Complete the look */}
      <section className="mt-24 border-t border-border pt-16">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
              Pairs with
            </p>
            <h2 className="mt-2 font-display text-3xl italic tracking-tight">
              Complete the look
            </h2>
          </div>
        </div>
        {pairs.length > 0 && (
          <div className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {pairs.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
        <CompleteTheLook anchorSlug={product.slug} catalog={all} />
      </section>
    </div>
  );
}
