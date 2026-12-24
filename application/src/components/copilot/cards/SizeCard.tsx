"use client";

import Link from "next/link";
import SafeImage from "@/components/ui/SafeImage";
import type { SizeChartData } from "@/lib/ai/fixtures";
import type { Product } from "@/lib/utils/types";

interface SizeCardProps {
  data: SizeChartData;
  productsBySlug: Map<string, Product>;
}

export default function SizeCard({ data, productsBySlug }: SizeCardProps) {
  const refs = data.referenceProducts
    .map((slug) => productsBySlug.get(slug))
    .filter((p): p is Product => Boolean(p));

  return (
    <div className="space-y-3 rounded-sm border border-border bg-background p-4">
      <div>
        <p className="text-[10px] uppercase tracking-[0.25em] text-accent">
          Size · translated
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Read from {data.brand}&apos;s chart · {Math.round(data.confidence * 100)}% confidence
        </p>
      </div>

      <div className="flex items-baseline justify-between gap-4 border-y border-border py-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
            {data.brand}
          </p>
          <p className="font-display text-3xl italic tracking-tight">{data.userSize}</p>
        </div>
        <p className="text-muted-foreground/40">→</p>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
            Solène
          </p>
          <p className="font-display text-3xl italic tracking-tight">
            {data.soleneRecommendation}
          </p>
        </div>
      </div>

      {refs.length > 0 && (
        <div>
          <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
            Holds for
          </p>
          <ul className="mt-2 grid grid-cols-3 gap-2">
            {refs.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/p/${p.slug}`}
                  className="block rounded-sm border border-border bg-card p-1.5 transition hover:border-foreground"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-secondary">
                    {p.images[0] && (
                      <SafeImage
                        src={p.images[0]}
                        alt={p.title}
                        fill
                        sizes="120px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[10px] leading-tight">
                    {p.title}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <ul className="space-y-1.5 text-xs italic text-muted-foreground">
        {data.fitNotes.map((n) => (
          <li key={n}>· {n}</li>
        ))}
      </ul>
    </div>
  );
}
