"use client";

import Link from "next/link";
import SafeImage from "@/components/ui/SafeImage";
import { useCart } from "@/contexts/CartContext";
import type { StyleBoardData } from "@/lib/ai/fixtures";
import type { Product } from "@/lib/utils/types";

interface StyleMatchCardProps {
  data: StyleBoardData;
  productsBySlug: Map<string, Product>;
}

export default function StyleMatchCard({ data, productsBySlug }: StyleMatchCardProps) {
  const { addItem } = useCart();

  return (
    <div className="space-y-3 rounded-sm border border-border bg-background p-4">
      <div>
        <p className="text-[10px] uppercase tracking-[0.25em] text-accent">
          Style board · read
        </p>
        <p className="mt-1 text-xs italic leading-relaxed text-muted-foreground">
          {data.silhouette} · {data.mood} · {data.era} · palette {data.palette.join(" · ")}
        </p>
      </div>

      <ol className="space-y-3">
        {data.matches.map((m, i) => {
          const product = productsBySlug.get(m.slug);
          if (!product) return null;
          const defaultSize =
            product.sizes.find((s) => s.inStock)?.name ?? product.sizes[0]?.name ?? "";
          return (
            <li
              key={m.slug}
              className="flex gap-3 rounded-sm border border-border bg-card p-3"
            >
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
                  <span className="rounded-sm bg-accent/10 px-1.5 py-0.5 text-[10px] uppercase tracking-[0.15em] text-accent">
                    {Math.round(m.confidence * 100)}% match
                  </span>
                </div>
                <p className="mt-1 text-xs italic text-muted-foreground">{m.reason}</p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{product.priceDisplay}</span>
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
                    className="rounded-sm border border-foreground bg-foreground px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-background hover:bg-foreground/90"
                  >
                    Add to bag
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
