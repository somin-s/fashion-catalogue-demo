"use client";

import Link from "next/link";
import SafeImage from "@/components/ui/SafeImage";
import type { Product } from "@/lib/utils/types";

interface InlineProductProps {
  product: Product;
}

/** Compact product card rendered inline inside a chat bubble. */
export default function InlineProduct({ product }: InlineProductProps) {
  return (
    <Link
      href={`/p/${product.slug}`}
      className="my-2 flex gap-3 rounded-sm border border-border bg-card p-3 transition hover:border-foreground"
    >
      <div className="relative size-16 shrink-0 overflow-hidden bg-secondary">
        {product.images[0] && (
          <SafeImage
            src={product.images[0]}
            alt={product.title}
            fill
            sizes="64px"
            className="object-cover"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-sm leading-tight tracking-tight">
          {product.title}
        </p>
        <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          {product.category} · {product.priceDisplay}
        </p>
        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
          {product.mood.join(" · ")}
        </p>
      </div>
    </Link>
  );
}
