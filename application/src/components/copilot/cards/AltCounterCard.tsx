"use client";

import Link from "next/link";
import SafeImage from "@/components/ui/SafeImage";
import { useCart } from "@/contexts/CartContext";
import type { AltCounterData } from "@/lib/ai/counter";
import type { Product } from "@/lib/utils/types";

interface AltCounterCardProps {
  data: AltCounterData;
  productsBySlug: Map<string, Product>;
}

const REASON_LABEL: Record<AltCounterData["reason"], string> = {
  "oos":         "That size is gone — here are 3 in stock that hit the same brief",
  "over-budget": "Same idea, kinder price",
  "wrong-vibe":  "Same category, different mood",
};

export default function AltCounterCard({ data, productsBySlug }: AltCounterCardProps) {
  const { addItem } = useCart();
  const items = data.matches
    .map((m) => ({ match: m, product: productsBySlug.get(m.slug) }))
    .filter((x): x is { match: typeof x.match; product: Product } => Boolean(x.product));

  if (items.length === 0) {
    return (
      <p className="rounded-sm border border-dashed border-border bg-card px-3 py-3 text-xs italic text-muted-foreground">
        No close alternatives in the season — try a different filter, or ask the stylist.
      </p>
    );
  }

  return (
    <div className="space-y-3 rounded-sm border border-border bg-background p-4">
      <p className="text-[10px] uppercase tracking-[0.25em] text-accent">
        Stylist · alternatives
      </p>
      <p className="text-xs italic text-muted-foreground">{REASON_LABEL[data.reason]}.</p>

      <ol className="space-y-3">
        {items.map(({ match, product }, i) => {
          const defaultSize =
            product.sizes.find((s) => s.inStock)?.name ?? product.sizes[0]?.name ?? "";
          return (
            <li key={match.slug} className="flex gap-3 rounded-sm border border-border bg-card p-3">
              <Link
                href={`/p/${product.slug}`}
                className="relative block size-20 shrink-0 overflow-hidden bg-secondary"
              >
                {product.images[0] && (
                  <SafeImage
                    src={product.images[0]}
                    alt={product.title}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                )}
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <Link
                    href={`/p/${product.slug}`}
                    className="font-display text-sm leading-tight tracking-tight hover:text-accent"
                  >
                    0{i + 1} · {product.title}
                  </Link>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {product.priceDisplay}
                  </span>
                </div>
                <p className="mt-1 text-xs italic text-muted-foreground">{match.reason}</p>
                <button
                  type="button"
                  onClick={() =>
                    addItem({
                      sku: product.slug,
                      size: defaultSize,
                      colour: product.colours[0]?.name,
                      qty: 1,
                    })
                  }
                  className="mt-2 rounded-sm border border-foreground bg-foreground px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-background hover:bg-foreground/90"
                >
                  Add to bag
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
