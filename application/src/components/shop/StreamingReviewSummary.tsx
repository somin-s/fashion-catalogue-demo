"use client";

import { useEffect, useRef, useState } from "react";

interface StreamingReviewSummaryProps {
  slug: string;
}

/**
 * Fetches /api/review/[slug] on mount and streams the stylist-toned summary
 * into a single paragraph. Falls back silently to nothing if the model
 * is unreachable — the praised/criticised chip layout still carries the meaning.
 */
export default function StreamingReviewSummary({ slug }: StreamingReviewSummaryProps) {
  const [text, setText] = useState("");
  const [streaming, setStreaming] = useState(true);
  const [failed, setFailed] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const ctl = new AbortController();
    abortRef.current = ctl;

    (async () => {
      try {
        const res = await fetch(`/api/review/${slug}`, { signal: ctl.signal });
        if (!res.ok || !res.body) {
          setFailed(true);
          setStreaming(false);
          return;
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let acc = "";
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          acc += decoder.decode(value, { stream: true });
          setText(acc);
        }
        setStreaming(false);
      } catch (err) {
        if ((err as { name?: string }).name !== "AbortError") {
          setFailed(true);
          setStreaming(false);
        }
      }
    })();

    return () => ctl.abort();
  }, [slug]);

  if (failed && !text) return null;

  return (
    <div className="mt-6 border-l-2 border-accent bg-accent/5 px-5 py-4">
      <p className="text-[10px] uppercase tracking-[0.25em] text-accent">
        Stylist · review summary
      </p>
      <p className="mt-3 text-sm italic leading-relaxed text-foreground">
        {text}
        {streaming && (
          <span
            aria-hidden
            className="ml-0.5 inline-block h-3 w-px translate-y-0.5 animate-pulse bg-foreground"
          />
        )}
      </p>
    </div>
  );
}
