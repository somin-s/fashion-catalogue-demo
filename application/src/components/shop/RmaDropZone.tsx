"use client";

import { useCallback, useMemo, useState } from "react";
import RmaCard from "@/components/copilot/cards/RmaCard";
import { cn } from "@/lib/utils";
import type { DropData } from "@/lib/ai/fixtures";
import type { Product } from "@/lib/utils/types";

interface RmaDropZoneProps {
  /** Catalog — needed to render item thumbnails inside RmaCard. */
  products: Product[];
}

/**
 * Receipt drop-zone for the Account page. Hits /api/pdf/parse with the
 * dropped file, then renders the M5d RmaCard inline if the file is a
 * recognised receipt. Matches the panel drop UX.
 */
export default function RmaDropZone({ products }: RmaDropZoneProps) {
  const productsBySlug = useMemo(
    () => new Map(products.map((p) => [p.slug, p])),
    [products],
  );
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [parsed, setParsed] = useState<DropData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(async (file: File) => {
    setBusy(true);
    setError(null);
    setParsed(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/pdf/parse", { method: "POST", body: fd });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as DropData;
      setParsed(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "parse failed");
    } finally {
      setBusy(false);
    }
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (file) void handleFile(file);
    },
    [handleFile],
  );

  const onPick = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) void handleFile(file);
    },
    [handleFile],
  );

  // Result: receipt → RmaCard. Other intents → friendly message.
  if (parsed) {
    if (parsed.intent === "receipt") {
      return (
        <div className="space-y-3">
          <RmaCard data={parsed.data} productsBySlug={productsBySlug} />
          <button
            type="button"
            onClick={() => setParsed(null)}
            className="text-[11px] uppercase tracking-[0.25em] text-muted-foreground hover:text-foreground"
          >
            ← Drop a different file
          </button>
        </div>
      );
    }
    return (
      <div className="space-y-3 rounded-sm border border-dashed border-border bg-card p-6 text-center">
        <p className="text-sm italic text-muted-foreground">
          That looked like {parsed.intent}, not a receipt. Drop a receipt PDF or
          ask the stylist panel about it.
        </p>
        <button
          type="button"
          onClick={() => setParsed(null)}
          className="text-[11px] uppercase tracking-[0.25em] text-muted-foreground hover:text-foreground"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
      className={cn(
        "block cursor-pointer rounded-sm border border-dashed bg-card px-6 py-12 text-center transition",
        dragOver ? "border-accent bg-accent/5" : "border-border hover:border-foreground",
      )}
    >
      <input
        type="file"
        accept="application/pdf,image/*"
        className="sr-only"
        onChange={onPick}
        disabled={busy}
      />
      <div>
        <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
          Returns
        </p>
        <p className="mt-3 font-display text-2xl italic tracking-tight">
          {busy ? "Reading…" : "Drop a receipt or photo"}
        </p>
        <p className="mx-auto mt-3 max-w-sm text-xs text-muted-foreground">
          PDF or image — we&apos;ll read the order, ask one question, and resolve it.
        </p>
        {error && (
          <p className="mt-4 text-xs italic text-destructive">
            Couldn&apos;t read that one — {error}.
          </p>
        )}
      </div>
    </label>
  );
}
