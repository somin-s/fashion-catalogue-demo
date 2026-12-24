import Link from "next/link";
import SafeImage from "@/components/ui/SafeImage";
import { getLooks } from "@/lib/data/looks";
import { getProducts } from "@/lib/data/products";

export default async function LookbookPage() {
  const [looks, products] = await Promise.all([getLooks(), getProducts()]);
  const bySlug = new Map(products.map((p) => [p.slug, p]));

  return (
    <div className="bg-background">
      {/* Editorial header */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-6 pt-20 pb-16 text-center">
          <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            Lookbook
          </p>
          <h1 className="mt-4 font-display text-6xl italic tracking-tight sm:text-7xl">
            Été 2026
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Six ways into the season — linen, silk, a coat that finishes everything.
            Each look is a small composition: one anchor, three pieces around it.
          </p>
          <p className="mt-6 text-[10px] uppercase tracking-[0.25em] text-accent">
            ⏵ Stylist captions and on-the-fly looks arrive in M4 / M8b
          </p>
        </div>
      </section>

      {/* Magazine spread — alternating sides */}
      <div className="mx-auto max-w-6xl px-6">
        {looks.map((look, i) => {
          const pieces = look.pieces
            .map((slug) => bySlug.get(slug))
            .filter(<T,>(p: T | undefined): p is T => Boolean(p));
          const imageFirst = i % 2 === 0;

          return (
            <section
              key={look.id}
              id={look.slug}
              className="grid items-center gap-10 border-b border-border py-20 last:border-b-0 lg:grid-cols-12 lg:gap-16"
            >
              <div
                className={`${imageFirst ? "lg:order-1" : "lg:order-2"} lg:col-span-7`}
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-secondary sm:aspect-[16/10]">
                  <SafeImage
                    src={look.hero}
                    alt={look.title}
                    fill
                    sizes="(min-width: 1024px) 56vw, 100vw"
                    className="object-cover"
                  />
                </div>
              </div>
              <div
                className={`${imageFirst ? "lg:order-2" : "lg:order-1"} lg:col-span-5`}
              >
                <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
                  {look.season} · {look.mood}
                </p>
                <h2 className="mt-3 font-display text-4xl italic tracking-tight sm:text-5xl">
                  {look.title}
                </h2>
                {look.caption && (
                  <p className="mt-5 max-w-md text-sm leading-relaxed text-muted-foreground">
                    {look.caption}
                  </p>
                )}

                {pieces.length > 0 && (
                  <ol className="mt-8 space-y-3">
                    {pieces.map((p, idx) => (
                      <li key={p.id} className="flex items-baseline gap-4 text-sm">
                        <span className="font-display text-xs italic text-muted-foreground">
                          0{idx + 1}
                        </span>
                        <Link
                          href={`/p/${p.slug}`}
                          className="flex-1 border-b border-transparent transition hover:border-foreground"
                        >
                          <span className="font-display tracking-tight">{p.title}</span>
                          <span className="ml-3 text-xs text-muted-foreground">
                            {p.priceDisplay}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Closing CTA */}
      <section className="border-t border-border bg-card">
        <div className="mx-auto max-w-3xl px-6 py-20 text-center">
          <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            Compose your own
          </p>
          <h2 className="mt-3 font-display text-4xl italic tracking-tight sm:text-5xl">
            Tell us the occasion.
          </h2>
          <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-muted-foreground">
            Drop a tear sheet or describe the day. Our stylist composes a look,
            piece by piece, with reasoning you can read.
          </p>
          <Link
            href="/shop"
            className="mt-8 inline-block text-xs uppercase tracking-[0.25em] text-foreground hover:text-accent"
          >
            Browse the shop →
          </Link>
        </div>
      </section>
    </div>
  );
}
