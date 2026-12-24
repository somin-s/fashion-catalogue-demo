"use client";

import Link from "next/link";
import { useEffect } from "react";

interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Route-level error boundary. Fires when a server component throws or a
 * client component bubbles an error up. Keeps the brand voice; does not
 * leak stack traces.
 */
export default function RouteError({ error, reset }: ErrorBoundaryProps) {
  useEffect(() => {
    // In production we'd ship this to a real telemetry sink.
    console.error("[Solène] route error:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center">
      <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
        Solène · interrupted
      </p>
      <h1 className="mt-4 font-display text-5xl italic tracking-tight">
        Something didn&apos;t load.
      </h1>
      <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-muted-foreground">
        A small thing went sideways. Try again, or move on — the rest of the season is still here.
      </p>
      <div className="mt-10 flex justify-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="rounded-sm bg-foreground px-6 py-3 text-xs uppercase tracking-[0.25em] text-background hover:bg-foreground/90"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-sm border border-border px-6 py-3 text-xs uppercase tracking-[0.25em] text-foreground hover:border-foreground"
        >
          Back to home
        </Link>
      </div>
      {error.digest && (
        <p className="mt-12 text-[10px] uppercase tracking-[0.2em] text-muted-foreground/60">
          Reference · {error.digest}
        </p>
      )}
    </div>
  );
}
