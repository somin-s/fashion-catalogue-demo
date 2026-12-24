"use client";

import { useCallback, useMemo, useState } from "react";
import OutfitAnchorCard from "@/components/copilot/cards/OutfitAnchorCard";
import { OutfitAnchorSkeleton } from "@/components/copilot/CardSkeletons";
import { useCart } from "@/contexts/CartContext";
import type { OutfitAnchorData } from "@/lib/ai/outfit";
import type { Product } from "@/lib/utils/types";

interface CompleteTheLookProps {
  anchorSlug: string;
  catalog: Product[];
}

/**
 * M8a — anchor-mode outfit composer.
 *
 * Lazy-loaded: shows a "Build the outfit" CTA, fetches /api/outfit on click,
 * then renders the AI-reasoned 3-piece complementary outfit.
 */
export default function CompleteTheLook({ anchorSlug, catalog }: CompleteTheLookProps) {
  const { items } = useCart();
  const [data, setData] = useState<OutfitAnchorData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const productsBySlug = useMemo(
    () => new Map(catalog.map((p) => [p.slug, p])),
    [catalog],
  );

  const fire = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/outfit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          anchor: anchorSlug,
          cartSkus: items.map((i) => i.sku),
        }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { detail?: string; error?: string };
        throw new Error(j.detail ?? j.error ?? `HTTP ${res.status}`);
      }
      const json = (await res.json()) as { data: OutfitAnchorData };
      setData(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "outfit-failed");
    } finally {
      setBusy(false);
    }
  }, [anchorSlug, items]);

  if (data) {
    return (
      <div className="mt-10">
        <OutfitAnchorCard data={data} productsBySlug={productsBySlug} />
        <button
          type="button"
          onClick={fire}
          disabled={busy}
          className="mt-3 text-[11px] uppercase tracking-[0.25em] text-muted-foreground hover:text-foreground"
        >
          {busy ? "Rebuilding…" : "↻ Build a different outfit"}
        </button>
      </div>
    );
  }

  return (
    <div className="mt-10">
      <div className="rounded-sm border border-dashed border-border bg-card p-5">
        <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
          Or have the stylist compose it
        </p>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-foreground">
          Three pieces from the season that go with this anchor — shoes, bag, jewellery — with reasoning per slot.
        </p>
        <button
          type="button"
          onClick={fire}
          disabled={busy}
          className="mt-4 rounded-sm bg-foreground px-5 py-2.5 text-[11px] uppercase tracking-[0.25em] text-background hover:bg-foreground/90 disabled:bg-muted disabled:text-muted-foreground"
        >
          {busy ? "Building the outfit…" : "Build the outfit"}
        </button>
        {error && (
          <p className="mt-3 text-xs italic text-destructive">
            Stylist offline — {error}.
          </p>
        )}
      </div>
      {busy && (
        <div className="mt-4">
          <OutfitAnchorSkeleton />
        </div>
      )}
    </div>
  );
}
