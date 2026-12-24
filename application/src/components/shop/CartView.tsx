"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import SafeImage from "@/components/ui/SafeImage";
import ObjectionCard from "@/components/copilot/cards/ObjectionCard";
import { useCart } from "@/contexts/CartContext";
import type { ObjectionData } from "@/lib/ai/counter";
import { formatPriceEur } from "@/lib/utils";
import type { Product } from "@/lib/utils/types";

const FREE_SHIP_THRESHOLD = 200;

interface CartViewProps {
  productMap: Record<string, Product>;
}

export default function CartView({ productMap }: CartViewProps) {
  const { items, updateQty, removeItem } = useCart();

  const lines = useMemo(
    () =>
      items
        .map((it) => ({ ...it, product: productMap[it.sku] }))
        .filter((l): l is typeof l & { product: Product } => Boolean(l.product)),
    [items, productMap],
  );

  const subtotal = lines.reduce((s, l) => s + l.product.priceEur * l.qty, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIP_THRESHOLD ? 0 : 12;
  const total = subtotal + shipping;
  const freeShipDelta = FREE_SHIP_THRESHOLD - subtotal;

  const productsBySlug = useMemo(
    () => new Map(Object.entries(productMap)),
    [productMap],
  );

  // M7c · objection counter — fetch when cart changes, debounce a moment so
  // the request doesn't fire on every keystroke equivalent.
  const [objection, setObjection] = useState<ObjectionData | null>(null);
  useEffect(() => {
    if (lines.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clear stale objection when cart empties
      setObjection(null);
      return;
    }
    const ctl = new AbortController();
    const timer = window.setTimeout(() => {
      fetch("/api/counter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: ctl.signal,
        body: JSON.stringify({
          type: "objection",
          cart: lines.map((l) => ({
            sku: l.sku,
            qty: l.qty,
            unitPrice: l.product.priceEur,
          })),
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((j) => {
          if (j?.data) setObjection(j.data as ObjectionData);
        })
        .catch(() => {
          // silent — objection is non-critical
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      ctl.abort();
    };
  }, [lines]);

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
          Panier
        </p>
        <h1 className="mt-4 font-display text-5xl italic tracking-tight">
          Your bag is empty
        </h1>
        <p className="mx-auto mt-5 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Browse the shop, drop a tear sheet to the stylist, or speak an occasion —
          we&apos;ll fill it.
        </p>
        <Link
          href="/shop"
          className="mt-10 inline-block text-xs uppercase tracking-[0.25em] text-foreground hover:text-accent"
        >
          Browse the shop →
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <div className="flex items-end justify-between border-b border-border pb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            Panier
          </p>
          <h1 className="mt-2 font-display text-5xl italic tracking-tight">
            Your bag
          </h1>
        </div>
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          {lines.length} {lines.length === 1 ? "piece" : "pieces"}
        </p>
      </div>

      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-8">
          {lines.map((l) => (
            <li key={`${l.sku}-${l.size}-${l.colour ?? "_"}`} className="flex gap-5">
              <Link
                href={`/p/${l.product.slug}`}
                className="relative block size-28 shrink-0 overflow-hidden bg-secondary sm:size-32"
              >
                {l.product.images[0] && (
                  <SafeImage
                    src={l.product.images[0]}
                    alt={l.product.title}
                    fill
                    sizes="128px"
                    className="object-cover"
                  />
                )}
              </Link>
              <div className="flex flex-1 flex-col">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Link
                      href={`/p/${l.product.slug}`}
                      className="font-display text-lg leading-tight tracking-tight hover:text-accent"
                    >
                      {l.product.title}
                    </Link>
                    <p className="mt-1 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                      Size {l.size}
                      {l.colour && ` · ${l.colour}`}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm">
                    {formatPriceEur(l.product.priceEur * l.qty)}
                  </p>
                </div>

                <div className="mt-auto flex items-end justify-between pt-4">
                  <div className="inline-flex items-center gap-1 border border-border">
                    <button
                      type="button"
                      onClick={() => updateQty(l.sku, l.size, l.qty - 1)}
                      className="size-8 text-sm hover:bg-secondary"
                      aria-label="Decrease"
                    >
                      −
                    </button>
                    <span className="min-w-6 text-center text-sm">{l.qty}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(l.sku, l.size, l.qty + 1)}
                      className="size-8 text-sm hover:bg-secondary"
                      aria-label="Increase"
                    >
                      +
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(l.sku, l.size)}
                    className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="space-y-4 self-start border border-border bg-card p-6 lg:sticky lg:top-24">
          <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            Summary
          </p>
          <dl className="mt-2 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd>{formatPriceEur(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Shipping</dt>
              <dd>{shipping === 0 ? "Free" : formatPriceEur(shipping)}</dd>
            </div>
            <div className="flex justify-between border-t border-border pt-3 text-base">
              <dt>Total</dt>
              <dd className="font-display tracking-tight">{formatPriceEur(total)}</dd>
            </div>
          </dl>

          {freeShipDelta > 0 && (
            <p className="text-xs italic leading-relaxed text-accent">
              Free shipping on EU orders over €{FREE_SHIP_THRESHOLD} — you&apos;re{" "}
              {formatPriceEur(freeShipDelta)} away.
            </p>
          )}

          <Link
            href="/checkout"
            className="mt-2 block w-full rounded-sm bg-foreground py-4 text-center text-xs uppercase tracking-[0.3em] text-background hover:bg-foreground/90"
          >
            Proceed to checkout
          </Link>

          {objection && (
            <div className="border-t border-border pt-4">
              <ObjectionCard data={objection} productsBySlug={productsBySlug} />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
