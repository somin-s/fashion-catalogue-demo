"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import AltCounterCard from "@/components/copilot/cards/AltCounterCard";
import SizeFitCard from "@/components/copilot/cards/SizeFitCard";
import {
  AltCounterSkeleton,
  SizeFitSkeleton,
} from "@/components/copilot/CardSkeletons";
import { useCart } from "@/contexts/CartContext";
import type { AltCounterData, SizeFitData } from "@/lib/ai/counter";
import { cn } from "@/lib/utils";
import type { Product } from "@/lib/utils/types";

interface PdpActionsProps {
  product: Product;
  /** Catalog passed by the PDP for AltCounterCard's productsBySlug. */
  catalog: Product[];
}

export default function PdpActions({ product, catalog }: PdpActionsProps) {
  const { addItem } = useCart();
  const inStockSizes = product.sizes.filter((s) => s.inStock);
  const defaultSize = inStockSizes[0]?.name ?? product.sizes[0]?.name ?? "";
  const inStockColours = product.colours.filter((c) => c.inStock);
  const defaultColour = inStockColours[0]?.name ?? product.colours[0]?.name;

  const productsBySlug = useMemo(
    () => new Map(catalog.map((p) => [p.slug, p])),
    [catalog],
  );

  const [size, setSize] = useState<string>(defaultSize);
  const [colour, setColour] = useState<string | undefined>(defaultColour);
  const [added, setAdded] = useState(false);

  // Counter state
  const [sizeFit, setSizeFit] = useState<SizeFitData | null>(null);
  const [sizeFitFor, setSizeFitFor] = useState<string | null>(null);
  const [sizeFitBusy, setSizeFitBusy] = useState(false);
  const [alt, setAlt] = useState<AltCounterData | null>(null);
  const [altFor, setAltFor] = useState<string | null>(null);
  const [altBusy, setAltBusy] = useState(false);

  function handleAdd() {
    if (!size) return;
    addItem({ sku: product.slug, size, colour, qty: 1 });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  }

  const sizeInStock = product.sizes.find((s) => s.name === size)?.inStock ?? false;

  const fireSizeFit = useCallback(async () => {
    if (!size) return;
    setSizeFitBusy(true);
    setSizeFitFor(size);
    setAlt(null);
    try {
      const res = await fetch("/api/counter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "size",
          productSlug: product.slug,
          askedSize: size,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { data: SizeFitData };
      setSizeFit(json.data);
    } catch {
      setSizeFit({
        verdict: "varies",
        reasoning: "Couldn't reach the stylist — try Ollama is running.",
      });
    } finally {
      setSizeFitBusy(false);
    }
  }, [product.slug, size]);

  const fireAltCounter = useCallback(
    async (oosSize: string) => {
      setAltBusy(true);
      setAltFor(oosSize);
      setSizeFit(null);
      try {
        const res = await fetch("/api/counter", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "alternative",
            productSlug: product.slug,
            askedSize: oosSize,
            reason: "oos",
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = (await res.json()) as { data: AltCounterData };
        setAlt(json.data);
      } catch {
        setAlt(null);
      } finally {
        setAltBusy(false);
      }
    },
    [product.slug],
  );

  function onSizeClick(name: string, inStock: boolean) {
    setSize(name);
    if (!inStock) {
      void fireAltCounter(name);
    } else {
      setAlt(null);
    }
  }

  return (
    <div className="space-y-8">
      {product.colours.length > 1 && (
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
            Colour — <span className="text-foreground">{colour}</span>
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {product.colours.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setColour(c.name)}
                disabled={!c.inStock}
                className={cn(
                  "size-7 rounded-full border transition",
                  c.name === colour
                    ? "ring-2 ring-foreground ring-offset-2 ring-offset-background"
                    : "border-border",
                  !c.inStock && "opacity-30",
                )}
                style={{ background: c.hex }}
                aria-label={c.name}
                title={c.name}
              />
            ))}
          </div>
        </div>
      )}

      <div>
        <div className="flex items-baseline justify-between">
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Size</p>
          <Link
            href="#size-translator"
            className="text-[10px] uppercase tracking-[0.18em] text-accent hover:text-foreground"
          >
            ↔ Translate from another brand
          </Link>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {product.sizes.map((s) => (
            <button
              key={s.name}
              type="button"
              onClick={() => onSizeClick(s.name, s.inStock)}
              className={cn(
                "rounded-sm border px-3 py-1.5 text-sm transition",
                s.name === size
                  ? "border-foreground bg-foreground text-background"
                  : s.inStock
                    ? "border-border text-foreground hover:border-foreground"
                    : "border-border text-muted-foreground line-through hover:border-accent",
              )}
              title={s.inStock ? undefined : "Sold out — see alternatives"}
            >
              {s.name}
            </button>
          ))}
        </div>

        {/* M7a · Will it fit? */}
        {sizeInStock && (
          <button
            type="button"
            onClick={fireSizeFit}
            disabled={sizeFitBusy}
            className="mt-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground transition hover:text-foreground disabled:opacity-50"
          >
            {sizeFitBusy ? "Asking the stylist…" : "→ Will it fit?"}
          </button>
        )}
      </div>

      {/* Cards — render below the size block so they're visible without scroll */}
      {sizeFitBusy && !sizeFit && <SizeFitSkeleton />}
      {sizeFit && sizeFitFor && (
        <SizeFitCard
          data={sizeFit}
          askedSize={sizeFitFor}
          onSelectSuggested={(s) => setSize(s)}
        />
      )}

      {altBusy && !alt && <AltCounterSkeleton />}
      {alt && altFor && (
        <AltCounterCard data={alt} productsBySlug={productsBySlug} />
      )}

      <button
        type="button"
        onClick={handleAdd}
        disabled={!sizeInStock}
        className={cn(
          "w-full rounded-sm py-4 text-xs uppercase tracking-[0.3em] transition",
          sizeInStock
            ? "bg-foreground text-background hover:bg-foreground/90"
            : "bg-muted text-muted-foreground",
        )}
      >
        {added ? "Added · view cart" : sizeInStock ? "Add to cart" : "Sold out — see alternatives above"}
      </button>
    </div>
  );
}
