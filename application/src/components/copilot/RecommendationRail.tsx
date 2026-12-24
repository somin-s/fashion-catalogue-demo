"use client";

import Link from "next/link";
import SafeImage from "@/components/ui/SafeImage";
import type { Product } from "@/lib/utils/types";

export interface RecommendationItem {
  slug: string;
  reason: string;
}

interface RecommendationRailProps {
  /** Optional eyebrow / headline rendered above the rail. */
  eyebrow?: string;
  headline?: string;
  items: RecommendationItem[];
  productsBySlug: Map<string, Product>;
  /** "row" = inline in chat (compact); "grid" = full-page rail (landing). */
  layout?: "row" | "grid";
}

export default function RecommendationRail({
  eyebrow,
  headline,
  items,
  productsBySlug,
  layout = "row",
}: RecommendationRailProps) {
  const resolved = items
    .map((i) => ({ item: i, product: productsBySlug.get(i.slug) }))
    .filter((x): x is { item: typeof x.item; product: Product } => Boolean(x.product));

  if (resolved.length === 0) return null;

  const isGrid = layout === "grid";

  return (
    <div className={isGrid ? "" : "space-y-3 rounded-sm border border-border bg-background p-4"}>
      {(eyebrow || headline) && (
        <div>
          {eyebrow && (
            <p className="text-[10px] uppercase tracking-[0.25em] text-accent">
              {eyebrow}
            </p>
          )}
          {headline && (
            <h3
              className={
                isGrid
                  ? "mt-2 font-display text-4xl italic tracking-tight"
                  : "mt-1 font-display text-lg italic tracking-tight"
              }
            >
              {headline}
            </h3>
          )}
        </div>
      )}

      <ul
        className={
          isGrid
            ? "mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3"
            : "grid grid-cols-3 gap-2"
        }
      >
        {resolved.map(({ item, product }) => (
          <li key={item.slug}>
            <Link
              href={`/p/${product.slug}`}
              className={
                isGrid
                  ? "group block"
                  : "block rounded-sm border border-border bg-card p-2 transition hover:border-foreground"
              }
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-secondary">
                {product.images[0] && (
                  <SafeImage
                    src={product.images[0]}
                    alt={product.title}
                    fill
                    sizes={isGrid ? "(min-width: 1024px) 33vw, 100vw" : "120px"}
                    className={
                      isGrid
                        ? "object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                        : "object-cover"
                    }
                  />
                )}
              </div>
              <p
                className={
                  isGrid
                    ? "mt-3 font-display text-lg leading-tight tracking-tight"
                    : "mt-2 font-display text-sm leading-tight tracking-tight"
                }
              >
                {product.title}
              </p>
              <p
                className={
                  isGrid
                    ? "mt-1 text-xs text-muted-foreground"
                    : "text-[10px] text-muted-foreground"
                }
              >
                {product.priceDisplay}
              </p>
              <p
                className={
                  isGrid
                    ? "mt-2 max-w-md text-sm italic leading-relaxed text-muted-foreground"
                    : "mt-1 line-clamp-3 text-[11px] italic leading-snug text-muted-foreground"
                }
              >
                {item.reason}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
