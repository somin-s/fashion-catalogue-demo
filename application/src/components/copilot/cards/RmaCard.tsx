"use client";

import Link from "next/link";
import { useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import { formatPriceEur } from "@/lib/utils";
import type { ReceiptData } from "@/lib/ai/fixtures";
import type { Product } from "@/lib/utils/types";

const SYMPTOMS = [
  { id: "fit-too-small",   label: "Fit · too small" },
  { id: "fit-too-large",   label: "Fit · too large" },
  { id: "fit-wrong-prop",  label: "Fit · wrong proportions" },
  { id: "fabric-quality",  label: "Fabric · different from description" },
  { id: "colour-mismatch", label: "Colour · different from photo" },
  { id: "style-not-suit",  label: "Style · didn't suit me" },
  { id: "delivery-issue",  label: "Delivery · arrived damaged or late" },
] as const;

interface RmaCardProps {
  data: ReceiptData;
  productsBySlug: Map<string, Product>;
}

export default function RmaCard({ data, productsBySlug }: RmaCardProps) {
  const [symptom, setSymptom] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);

  const items = data.items
    .map((it) => ({ it, product: productsBySlug.get(it.sku) }))
    .filter((x): x is { it: typeof x.it; product: Product } => Boolean(x.product));

  const total = items.reduce((s, x) => s + x.it.unitPrice * x.it.qty, 0);

  function submit() {
    if (!symptom) return;
    const id = `RMA-${new Date().getFullYear()}-${Math.floor(Math.random() * 9000 + 1000)}`;
    setSubmitted(id);
  }

  if (submitted) {
    return (
      <div className="space-y-3 rounded-sm border border-accent bg-accent/5 p-4">
        <p className="text-[10px] uppercase tracking-[0.25em] text-accent">
          Return · opened
        </p>
        <p className="font-display text-2xl italic tracking-tight">{submitted}</p>
        {items.length > 0 && (
          <ul className="flex gap-2">
            {items.map(({ it, product }) => (
              <li key={`${it.sku}-${it.size}`} className="relative size-14 overflow-hidden bg-secondary">
                {product.images[0] && (
                  <SafeImage
                    src={product.images[0]}
                    alt={product.title}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs leading-relaxed text-muted-foreground">
          We&apos;ve emailed a prepaid label to {data.customerEmail}. Drop the
          package at any La Poste — refund posts when we receive it.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-sm border border-border bg-background p-4">
      <div>
        <p className="text-[10px] uppercase tracking-[0.25em] text-accent">
          Receipt · read
        </p>
        <p className="mt-1 font-display text-lg italic tracking-tight">
          Order {data.orderId}
        </p>
        <p className="text-xs text-muted-foreground">
          {data.customerName} · {data.date} · {data.status}
        </p>
      </div>

      {items.length > 0 && (
        <ul className="space-y-2 border-y border-border py-3">
          {items.map(({ it, product }) => (
            <li key={`${it.sku}-${it.size}`} className="flex items-center gap-3">
              <Link
                href={`/p/${product.slug}`}
                className="relative block size-14 shrink-0 overflow-hidden bg-secondary"
              >
                {product.images[0] && (
                  <SafeImage
                    src={product.images[0]}
                    alt={product.title}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                )}
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/p/${product.slug}`}
                  className="font-display text-sm leading-tight tracking-tight hover:text-accent"
                >
                  {product.title}
                </Link>
                <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                  size {it.size} · qty {it.qty}
                </p>
              </div>
              <p className="shrink-0 text-xs">
                {formatPriceEur(it.unitPrice * it.qty)}
              </p>
            </li>
          ))}
          <li className="flex items-center justify-between pt-1 text-xs">
            <span className="text-muted-foreground">Total paid</span>
            <span className="font-display text-sm tracking-tight">{formatPriceEur(total)}</span>
          </li>
        </ul>
      )}

      <fieldset>
        <legend className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
          What went wrong?
        </legend>
        <div className="mt-2 grid gap-1">
          {SYMPTOMS.map((s) => (
            <label
              key={s.id}
              className={`flex cursor-pointer items-center gap-3 rounded-sm border px-3 py-2 text-xs transition ${
                symptom === s.id
                  ? "border-foreground bg-foreground/5"
                  : "border-border hover:border-foreground/60"
              }`}
            >
              <input
                type="radio"
                name="symptom"
                value={s.id}
                checked={symptom === s.id}
                onChange={() => setSymptom(s.id)}
                className="size-3"
              />
              {s.label}
            </label>
          ))}
        </div>
      </fieldset>

      <button
        type="button"
        onClick={submit}
        disabled={!symptom}
        className="w-full rounded-sm bg-foreground py-2.5 text-[11px] uppercase tracking-[0.25em] text-background hover:bg-foreground/90 disabled:bg-muted disabled:text-muted-foreground"
      >
        Open return
      </button>
    </div>
  );
}
