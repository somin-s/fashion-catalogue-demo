"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import VoiceButton from "@/components/copilot/VoiceButton";
import useVoice from "@/hooks/useVoice";
import { cn } from "@/lib/utils";

interface SearchInputProps {
  /** Initial value (e.g. echoing back the current ?q=). */
  initialValue?: string;
  /** Layout flavor — "header" is compact, "hero" is the big landing variant. */
  variant?: "header" | "hero";
  /** Override the placeholder copy. */
  placeholder?: string;
  className?: string;
}

const DEFAULT_PLACEHOLDER = "Tell us where you're going…";

export default function SearchInput({
  initialValue = "",
  variant = "header",
  placeholder = DEFAULT_PLACEHOLDER,
  className,
}: SearchInputProps) {
  const router = useRouter();
  const [value, setValue] = useState(initialValue);
  const [submitting, setSubmitting] = useState(false);
  const voice = useVoice();

  const submitTo = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      setSubmitting(true);
      router.push(`/shop?q=${encodeURIComponent(trimmed)}`);
    },
    [router],
  );

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    submitTo(value);
  }

  const handleVoice = useCallback(async () => {
    if (voice.state === "recording") {
      try {
        const transcript = await voice.stop();
        if (transcript) {
          setValue(transcript);
          submitTo(transcript);
        }
      } catch {
        // surfaced via voice.error
      }
      return;
    }
    if (voice.state === "idle" || voice.state === "error") {
      try {
        await voice.start();
      } catch {
        // surfaced via voice.error
      }
    }
  }, [submitTo, voice]);

  const dynamicPlaceholder =
    voice.state === "recording"
      ? "Listening…"
      : voice.state === "transcribing"
        ? "Transcribing…"
        : placeholder;

  if (variant === "hero") {
    return (
      <form onSubmit={onSubmit} className={cn("relative w-full max-w-xl", className)}>
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={dynamicPlaceholder}
          aria-label="Search"
          disabled={voice.state !== "idle" && voice.state !== "error"}
          className="h-14 w-full rounded-sm border border-foreground/20 bg-background/95 pl-12 pr-44 text-base shadow-sm placeholder:italic placeholder:text-muted-foreground/80 focus:border-foreground focus:outline-none disabled:opacity-80"
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-2">
          <VoiceButton
            state={voice.state}
            supported={voice.supported}
            onClick={handleVoice}
            variant="hero"
          />
          <button
            type="submit"
            disabled={submitting || !value.trim()}
            className="rounded-sm bg-foreground px-5 py-2.5 text-[11px] uppercase tracking-[0.25em] text-background hover:bg-foreground/90 disabled:bg-muted disabled:text-muted-foreground"
          >
            {submitting ? "…" : "Search"}
          </button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={onSubmit} className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={dynamicPlaceholder}
        aria-label="Search"
        disabled={voice.state !== "idle" && voice.state !== "error"}
        className="h-9 w-64 rounded-sm border border-border bg-secondary/40 pl-9 pr-10 text-sm placeholder:italic placeholder:text-muted-foreground/70 focus:border-foreground focus:bg-background focus:outline-none disabled:opacity-80"
      />
      {voice.supported && (
        <button
          type="button"
          onClick={handleVoice}
          aria-label={voice.state === "recording" ? "Stop" : "Voice"}
          className={cn(
            "absolute right-1.5 top-1/2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-sm transition",
            voice.state === "recording"
              ? "bg-accent text-background"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {voice.state === "recording" ? (
            <span className="size-2 rounded-full bg-background" aria-hidden />
          ) : (
            <svg className="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 1 0 6 0V5a3 3 0 0 0-3-3z" />
              <path d="M19 10v2a7 7 0 1 1-14 0v-2M12 19v3" strokeLinecap="round" />
            </svg>
          )}
        </button>
      )}
    </form>
  );
}
