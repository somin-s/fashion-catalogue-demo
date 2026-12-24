"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import RecommendationRail from "@/components/copilot/RecommendationRail";
import { RecommendRailSkeleton } from "@/components/copilot/CardSkeletons";
import type { RecommendData } from "@/lib/ai/recommend";
import { cn } from "@/lib/utils";
import type { Customer, Product } from "@/lib/utils/types";

const STORAGE_KEY = "solene:persona:v1";

interface WarmContextSectionProps {
  customers: Customer[];
  products: Product[];
}

/**
 * M9b — warm-context rail on landing. Reads the active persona from
 * localStorage (set by the account page on mount, or via the inline chips
 * here) and surfaces 3 fresh picks tied to that customer's history.
 *
 * If no persona is active, renders a quiet "demo as" picker.
 */
export default function WarmContextSection({ customers, products }: WarmContextSectionProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [data, setData] = useState<RecommendData | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const productsBySlug = useMemo(
    () => new Map(products.map((p) => [p.slug, p])),
    [products],
  );
  const activeCustomer = customers.find((c) => c.id === activeId);

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw && customers.some((c) => c.id === raw)) {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- hydration pattern
        setActiveId(raw);
      }
    } catch {
      // ignore
    }
    setHydrated(true);
  }, [customers]);

  // Persist
  useEffect(() => {
    if (!hydrated) return;
    try {
      if (activeId) window.localStorage.setItem(STORAGE_KEY, activeId);
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, [activeId, hydrated]);

  // Fetch warm-context recs when persona changes
  useEffect(() => {
    if (!activeId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clear stale rail when persona resets
      setData(null);
      return;
    }
    const ctl = new AbortController();
    setBusy(true);
    setError(null);
    fetch("/api/recommend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: ctl.signal,
      body: JSON.stringify({ mode: "warm-context", customerId: activeId }),
    })
      .then(async (r) => {
        if (!r.ok) {
          const j = (await r.json().catch(() => ({}))) as { detail?: string; error?: string };
          throw new Error(j.detail ?? j.error ?? `HTTP ${r.status}`);
        }
        const j = (await r.json()) as { data: RecommendData };
        setData(j.data);
      })
      .catch((err) => {
        if ((err as { name?: string }).name === "AbortError") return;
        setError(err instanceof Error ? err.message : "recommend-failed");
      })
      .finally(() => setBusy(false));

    return () => ctl.abort();
  }, [activeId]);

  const pickPersona = useCallback((id: string | null) => setActiveId(id), []);

  // ── Render ─────────────────────────────────────────────────────────────

  return (
    <section className="border-y border-border bg-card">
      <div className="mx-auto max-w-7xl px-6 py-16">
        {/* Headline + persona chips */}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
              {activeCustomer ? "Stylist · warm context" : "Demo · persona switch"}
            </p>
            <h2 className="mt-2 font-display text-4xl italic tracking-tight">
              {activeCustomer
                ? data?.headline ?? `Since last time, ${activeCustomer.name.split(" ")[0]}`
                : "Who's visiting?"}
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => pickPersona(null)}
              className={cn(
                "rounded-full border px-3 py-1 text-[11px] uppercase tracking-[0.2em] transition",
                activeId === null
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-background text-muted-foreground hover:border-foreground hover:text-foreground",
              )}
            >
              New visitor
            </button>
            {customers.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => pickPersona(c.id)}
                className={cn(
                  "rounded-full border px-3 py-1 text-[11px] uppercase tracking-[0.2em] transition",
                  activeId === c.id
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-background text-muted-foreground hover:border-foreground hover:text-foreground",
                )}
              >
                {c.name.split(" ")[0]}
              </button>
            ))}
          </div>
        </div>

        {/* Body — varies by state */}
        {!activeCustomer && (
          <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted-foreground">
            Pick a seeded persona above to see the &ldquo;Since last time&rdquo; rail —
            three fresh picks the stylist surfaces for returning customers, grounded in
            what they&apos;ve viewed, saved, and bought.
          </p>
        )}

        {activeCustomer && busy && (
          <div className="mt-2">
            <RecommendRailSkeleton layout="grid" />
          </div>
        )}

        {activeCustomer && error && !data && (
          <p className="mt-8 text-sm italic text-destructive">
            Couldn&apos;t reach the stylist — {error}.
          </p>
        )}

        {activeCustomer && data && data.picks.length > 0 && (
          <div className="mt-2">
            <RecommendationRail
              items={data.picks}
              productsBySlug={productsBySlug}
              layout="grid"
            />
            <p className="mt-8 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
              Picks exclude what you&apos;ve already viewed, saved, or bought ·{" "}
              <Link href="/account" className="hover:text-foreground">
                See your account →
              </Link>
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
