"use client";

import Link from "next/link";
import { useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { useCart } from "@/contexts/CartContext";
import { formatPriceEur } from "@/lib/utils";
import type { OutfitAnchorData } from "@/lib/ai/outfit";
import type { Product } from "@/lib/utils/types";

interface OutfitAnchorCardProps {
  data: OutfitAnchorData;
  productsBySlug: Map<string, Product>;
}

export default function OutfitAnchorCard({ data, productsBySlug }: OutfitAnchorCardProps) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const pieces = data.pieces
    .map((p) => ({ piece: p, product: productsBySlug.get(p.slug) }))
    .filter((x): x is { piece: typeof x.piece; product: Product } => Boolean(x.product));

  const total = pieces.reduce((s, x) => s + x.product.priceEur, 0);

  function addAll() {
    for (const { product } of pieces) {
      const defaultSize =
        product.sizes.find((s) => s.inStock)?.name ?? product.sizes[0]?.name ?? "one-size";
      addItem({
        sku: product.slug,
        size: defaultSize,
        colour: product.colours[0]?.name,
        qty: 1,
      });
    }
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2000);
  }

  return (
    <div className="space-y-3 rounded-sm border border-border bg-background p-4">
      <p className="text-[10px] uppercase tracking-[0.25em] text-accent">
        Stylist · the rest of the look
      </p>

      <ul className={`grid gap-2 ${pieces.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
        {pieces.map(({ piece, product }) => (
          <li key={piece.slug}>
            <Link
              href={`/p/${product.slug}`}
              className="block rounded-sm border border-border bg-card p-2 transition hover:border-foreground"
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-secondary">
                {product.images[0] && (
                  <SafeImage
                    src={product.images[0]}
                    alt={product.title}
                    fill
                    sizes="200px"
                    className="object-cover"
                  />
                )}
              </div>
              <p className="mt-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                {piece.slot}
              </p>
              <p className="font-display text-sm leading-tight tracking-tight">
                {product.title}
              </p>
              <p className="mt-1 line-clamp-3 text-[11px] italic text-muted-foreground">
                {piece.reason}
              </p>
              <p className="mt-1 text-xs">{product.priceDisplay}</p>
            </Link>
          </li>
        ))}
      </ul>

      {data.tradeoff && (
        <p className="border-l-2 border-accent/60 bg-accent/5 px-3 py-2 text-xs italic leading-relaxed text-foreground">
          <span className="text-[10px] not-italic uppercase tracking-[0.2em] text-accent">
            Trade-off
          </span>
          <span className="mx-2 text-muted-foreground/40">·</span>
          {data.tradeoff}
        </p>
      )}

      <div className="flex items-center justify-between border-t border-border pt-3">
        <p className="text-xs text-muted-foreground">
          Plus the anchor · <span className="font-display tracking-tight text-foreground">{formatPriceEur(total)}</span> for the rest
        </p>
        <button
          type="button"
          onClick={addAll}
          className="rounded-sm bg-foreground px-4 py-2 text-[11px] uppercase tracking-[0.25em] text-background hover:bg-foreground/90"
        >
          {added ? "Added · view cart" : "Add the rest"}
        </button>
      </div>
    </div>
  );
}
