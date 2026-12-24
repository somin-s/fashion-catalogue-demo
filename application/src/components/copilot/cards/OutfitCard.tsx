"use client";

import Link from "next/link";
import { useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { useCart } from "@/contexts/CartContext";
import { formatPriceEur } from "@/lib/utils";
import type { OutfitBriefData } from "@/lib/ai/fixtures";
import type { Product } from "@/lib/utils/types";

interface OutfitCardProps {
  data: OutfitBriefData;
  productsBySlug: Map<string, Product>;
}

export default function OutfitCard({ data, productsBySlug }: OutfitCardProps) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);

  const pieces = data.outfit.pieces
    .map((p) => ({ piece: p, product: productsBySlug.get(p.slug) }))
    .filter((x): x is { piece: typeof x.piece; product: Product } => Boolean(x.product));

  const total = pieces.reduce((s, x) => s + x.product.priceEur, 0);

  function addAll() {
    for (const { product } of pieces) {
      const defaultSize =
        product.sizes.find((s) => s.inStock)?.name ?? product.sizes[0]?.name ?? "";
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
      <div>
        <p className="text-[10px] uppercase tracking-[0.25em] text-accent">
          Outfit · brief read
        </p>
        <p className="mt-1 text-xs italic leading-relaxed text-muted-foreground">
          {data.occasion} · {data.weather} · {data.dressCode}
        </p>
      </div>

      <ul className="grid grid-cols-2 gap-2">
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
                    sizes="160px"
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
              <p className="mt-1 line-clamp-2 text-[11px] italic text-muted-foreground">
                {piece.reason}
              </p>
              <p className="mt-1 text-xs">{product.priceDisplay}</p>
            </Link>
          </li>
        ))}
      </ul>

      {data.outfit.tradeoff && (
        <p className="border-l-2 border-accent/60 bg-accent/5 px-3 py-2 text-xs italic leading-relaxed text-foreground">
          <span className="text-[10px] not-italic uppercase tracking-[0.2em] text-accent">
            Trade-off
          </span>
          <span className="mx-2 text-muted-foreground/40">·</span>
          {data.outfit.tradeoff}
        </p>
      )}

      <div className="flex items-center justify-between border-t border-border pt-3">
        <p className="font-display text-base tracking-tight">{formatPriceEur(total)}</p>
        <button
          type="button"
          onClick={addAll}
          className="rounded-sm bg-foreground px-4 py-2 text-[11px] uppercase tracking-[0.25em] text-background hover:bg-foreground/90"
        >
          {added ? "Added all · view cart" : "Add all to bag"}
        </button>
      </div>
    </div>
  );
}
