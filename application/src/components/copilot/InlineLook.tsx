"use client";

import Link from "next/link";
import SafeImage from "@/components/ui/SafeImage";
import type { Look } from "@/lib/utils/types";

interface InlineLookProps {
  look: Look;
}

export default function InlineLook({ look }: InlineLookProps) {
  return (
    <Link
      href={`/lookbook#${look.slug}`}
      className="my-2 flex gap-3 rounded-sm border border-border bg-card p-3 transition hover:border-foreground"
    >
      <div className="relative size-16 shrink-0 overflow-hidden bg-secondary">
        <SafeImage src={look.hero} alt={look.title} fill sizes="64px" className="object-cover" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-display text-sm italic leading-tight tracking-tight">
          {look.title}
        </p>
        <p className="mt-0.5 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          {look.season} · {look.mood}
        </p>
        {look.caption && (
          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{look.caption}</p>
        )}
      </div>
    </Link>
  );
}
