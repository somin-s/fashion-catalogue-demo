import Link from "next/link";
import SafeImage from "@/components/ui/SafeImage";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/utils/types";

interface ProductCardProps {
  product: Product;
  /** Soft tags matched by NL search — shown as reasoning chips. Arrives M4. */
  matchedCriteria?: string[];
  className?: string;
}

export default function ProductCard({
  product,
  matchedCriteria,
  className,
}: ProductCardProps) {
  return (
    <Link
      href={`/p/${product.slug}`}
      className={cn(
        "group block",
        className
      )}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-secondary">
        {product.images[0] && (
          <SafeImage
            src={product.images[0]}
            alt={product.title}
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
        )}
        {!product.inStock && (
          <span className="absolute left-3 top-3 z-10 rounded-sm bg-background/90 px-2 py-1 text-[10px] uppercase tracking-[0.2em] text-foreground">
            Sold out
          </span>
        )}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-3">
        <p className="font-display text-lg leading-tight tracking-tight">
          {product.title}
        </p>
        <p className="shrink-0 text-sm text-muted-foreground">
          {product.priceDisplay}
        </p>
      </div>
      {product.mood?.length > 0 && (
        <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          {product.mood.slice(0, 2).join(" · ")}
        </p>
      )}
      {matchedCriteria && matchedCriteria.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {matchedCriteria.slice(0, 4).map((c) => (
            <span
              key={c}
              className="rounded-sm border border-accent/50 bg-accent/5 px-1.5 py-0.5 text-[10px] uppercase tracking-[0.15em] text-accent"
            >
              {c} ✓
            </span>
          ))}
        </div>
      )}
    </Link>
  );
}
