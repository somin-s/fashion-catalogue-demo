import Link from "next/link";
import VideoHero from "@/components/hero/VideoHero";
import VideoScene from "@/components/hero/VideoScene";
import CategoryChips from "@/components/shop/CategoryChips";
import ProductCard from "@/components/shop/ProductCard";
import SafeImage from "@/components/ui/SafeImage";
import WarmContextSection from "@/components/shop/WarmContextSection";
import { getCategories, getProducts } from "@/lib/data/products";
import { getLooks } from "@/lib/data/looks";
import { getCustomers } from "@/lib/data/customers";

const FEATURE_CARDS = [
  {
    tag: "M4",
    title: "Speak the occasion",
    body: '"Garden wedding, Provence, July, not white."',
  },
  {
    tag: "M5",
    title: "Drop a look",
    body: "A tear sheet or screenshot becomes three matches.",
  },
  {
    tag: "M5",
    title: "Translate a size",
    body: "Drop another brand's chart. We map it to ours.",
  },
  {
    tag: "M8",
    title: "Build the outfit",
    body: "Dress, shoes, bag, earrings — head to toe.",
  },
];

export default async function Home() {
  const categories = await getCategories();
  const products = await getProducts();
  const looks = await getLooks();
  const customers = await getCustomers();
  const featured = products
    .filter((p) => ["editorial", "romantic"].some((m) => p.mood.includes(m as never)))
    .slice(0, 4);

  return (
    <>
      <VideoHero
        src=""
        poster="/placeholder.svg"
        eyebrow="Solène · Été 2026"
        headline={
          <>
            Tell us where you&apos;re going.
            <br />
            <span className="not-italic">We&apos;ll dress you.</span>
          </>
        }
        subhead="An editorial fashion brand with a quiet AI stylist. Speak the occasion, drop a look, or browse the season."
        withSearch
      />

      {/* Category chips */}
      <section className="border-b border-border bg-background">
        <div className="mx-auto max-w-7xl px-6 py-10 text-center">
          <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            Shop the season
          </p>
          <div className="mt-5">
            <CategoryChips categories={categories} />
          </div>
        </div>
      </section>

      {/* M9b · Warm-context rail — "Since last time, shopper" for returning seeded customers */}
      <WarmContextSection customers={customers} products={products} />

      {/* Editorial scene 1 — left video */}
      <VideoScene
        src=""
        poster="/placeholder.svg"
        side="left"
        eyebrow="The lookbook"
        title="Été, en haut"
        body="The pieces that move. Bias-cut silk, linen that catches the light, a coat that finishes everything. Six looks for the season, captioned by the stylist."
        ctaLabel="See the lookbook"
        ctaHref="/lookbook"
      />

      {/* Featured rail */}
      <section className="border-y border-border bg-card">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
                Editor&apos;s favourites
              </p>
              <h2 className="mt-2 font-display text-4xl italic tracking-tight">
                Most reached for
              </h2>
            </div>
            <Link
              href="/shop"
              className="text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
            >
              All pieces →
            </Link>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      </section>

      {/* Editorial scene 2 — right video */}
      <VideoScene
        src=""
        poster="/placeholder.svg"
        side="right"
        eyebrow="The stylist"
        title="Tell us the occasion"
        body="A garden wedding in Provence. A first dinner at a new job. A return flight from somewhere warm. Speak it, drop a look you love, or describe the day — our stylist reads occasions, not keywords."
        ctaLabel="Browse the shop"
        ctaHref="/shop"
      />

      {/* What the stylist can do — inverse strip */}
      <section className="border-t border-border bg-foreground text-background">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-[10px] uppercase tracking-[0.3em] text-background/60">
              What the stylist can do
            </p>
            <h2 className="mt-3 font-display text-5xl italic tracking-tight">
              Quiet, considered, never breathless.
            </h2>
            <p className="mt-4 text-sm text-background/70">
              The AI underneath is real — wired piece by piece in milestones M4–M9.
              Today, placeholders.
            </p>
          </div>
          <div className="mt-12 grid gap-px bg-background/15 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURE_CARDS.map((c) => (
              <div key={c.title} className="bg-foreground px-6 py-10">
                <p className="text-[10px] uppercase tracking-[0.3em] text-accent">
                  {c.tag}
                </p>
                <p className="mt-3 font-display text-2xl tracking-tight">{c.title}</p>
                <p className="mt-2 text-sm text-background/70">{c.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Lookbook teaser strip */}
      <section className="bg-background">
        <div className="mx-auto max-w-7xl px-6 py-20">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
                Lookbook
              </p>
              <h2 className="mt-2 font-display text-4xl italic tracking-tight">
                Six ways into the season
              </h2>
            </div>
            <Link
              href="/lookbook"
              className="text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
            >
              All looks →
            </Link>
          </div>
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {looks.slice(0, 3).map((look) => (
              <Link key={look.id} href={`/lookbook#${look.slug}`} className="group block">
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-secondary">
                  <SafeImage
                    src={look.hero}
                    alt={look.title}
                    fill
                    sizes="(min-width: 1024px) 33vw, 100vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                </div>
                <p className="mt-3 font-display text-2xl italic tracking-tight">
                  {look.title}
                </p>
                {look.caption && (
                  <p className="mt-1 text-sm text-muted-foreground">{look.caption}</p>
                )}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
