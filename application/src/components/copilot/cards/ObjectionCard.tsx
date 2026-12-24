"use client";

import Link from "next/link";
import SafeImage from "@/components/ui/SafeImage";
import { useCart } from "@/contexts/CartContext";
import type { ObjectionData } from "@/lib/ai/counter";
import type { Product } from "@/lib/utils/types";

interface ObjectionCardProps {
  data: ObjectionData;
  productsBySlug: Map<string, Product>;
}

const TYPE_LABEL: Record<ObjectionData["type"], string> = {
  "free-ship": "Almost there",
  "bundle":    "Round it out",
  "try-on":    "30-day try-on",
};

export default function ObjectionCard({ data, productsBySlug }: ObjectionCardProps) {
  const { addItem } = useCart();
  const suggested = data.suggestedSlug ? productsBySlug.get(data.suggestedSlug) : undefined;

  function addSuggested() {
    if (!suggested) return;
    const defaultSize =
      suggested.sizes.find((s) => s.inStock)?.name ?? suggested.sizes[0]?.name ?? "one-size";
    addItem({
      sku: suggested.slug,
      size: defaultSize,
      colour: suggested.colours[0]?.name,
      qty: 1,
    });
  }

  return (
    <div className="space-y-3 rounded-sm border border-accent/40 bg-accent/5 p-4">
      <div>
        <p className="text-[10px] uppercase tracking-[0.25em] text-accent">
          Stylist · {TYPE_LABEL[data.type]}
        </p>
        <p className="mt-1 font-display text-lg italic tracking-tight">{data.headline}</p>
      </div>
      <p className="text-sm leading-relaxed text-foreground">{data.detail}</p>

      {suggested && (
        <div className="flex items-center gap-3 rounded-sm border border-border bg-background p-3">
          <Link
            href={`/p/${suggested.slug}`}
            className="relative block size-16 shrink-0 overflow-hidden bg-secondary"
          >
            {suggested.images[0] && (
              <SafeImage
                src={suggested.images[0]}
                alt={suggested.title}
                fill
                sizes="64px"
                className="object-cover"
              />
            )}
          </Link>
          <div className="min-w-0 flex-1">
            <Link
              href={`/p/${suggested.slug}`}
              className="font-display text-sm leading-tight tracking-tight hover:text-accent"
            >
              {suggested.title}
            </Link>
            <p className="text-xs text-muted-foreground">{suggested.priceDisplay}</p>
          </div>
          <button
            type="button"
            onClick={addSuggested}
            className="shrink-0 rounded-sm bg-foreground px-3 py-1.5 text-[10px] uppercase tracking-[0.2em] text-background hover:bg-foreground/90"
          >
            Add
          </button>
        </div>
      )}
    </div>
  );
}
