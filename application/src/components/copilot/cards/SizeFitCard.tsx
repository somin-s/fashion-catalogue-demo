"use client";

import type { SizeFitData } from "@/lib/ai/counter";
import { cn } from "@/lib/utils";

interface SizeFitCardProps {
  data: SizeFitData;
  askedSize: string;
  onSelectSuggested?: (size: string) => void;
}

const VERDICT_TONE: Record<SizeFitData["verdict"], string> = {
  "true-to-size": "border-accent/40 bg-accent/5 text-accent",
  "size-up":      "border-amber-500/40 bg-amber-500/5 text-amber-700",
  "size-down":    "border-amber-500/40 bg-amber-500/5 text-amber-700",
  "varies":       "border-border bg-card text-muted-foreground",
};

const VERDICT_LABEL: Record<SizeFitData["verdict"], string> = {
  "true-to-size": "True to size",
  "size-up":      "Size up",
  "size-down":    "Size down",
  "varies":       "Fit varies",
};

export default function SizeFitCard({ data, askedSize, onSelectSuggested }: SizeFitCardProps) {
  return (
    <div className="space-y-3 rounded-sm border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
            Will it fit · size {askedSize}
          </p>
          <p className="mt-1 font-display text-lg italic tracking-tight">
            {VERDICT_LABEL[data.verdict]}
          </p>
        </div>
        <span
          className={cn(
            "rounded-sm border px-2.5 py-1 text-[10px] uppercase tracking-[0.2em]",
            VERDICT_TONE[data.verdict],
          )}
        >
          {data.verdict}
        </span>
      </div>

      <p className="text-sm italic leading-relaxed text-foreground">{data.reasoning}</p>

      {data.suggestedSize && onSelectSuggested && (
        <button
          type="button"
          onClick={() => onSelectSuggested(data.suggestedSize!)}
          className="rounded-sm border border-foreground bg-foreground px-3 py-1.5 text-[11px] uppercase tracking-[0.25em] text-background hover:bg-foreground/90"
        >
          Try size {data.suggestedSize} →
        </button>
      )}
    </div>
  );
}
