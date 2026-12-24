"use client";

import { Mic, MicOff, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { VoiceState } from "@/hooks/useVoice";

interface VoiceButtonProps {
  state: VoiceState;
  supported: boolean;
  /** Click handler — caller wires start/stop based on current state. */
  onClick: () => void;
  /** Style flavor — "panel" sits in the chat composer; "hero" overlays the landing search bar. */
  variant?: "panel" | "hero";
  disabled?: boolean;
  className?: string;
}

/**
 * Microphone toggle. Visual state mirrors useVoice():
 *   idle         → mic icon, neutral
 *   recording    → mic icon, rouge ring + pulse
 *   transcribing → spinner
 *   error        → mic-off, muted
 */
export default function VoiceButton({
  state,
  supported,
  onClick,
  variant = "panel",
  disabled,
  className,
}: VoiceButtonProps) {
  if (!supported) return null;

  const isBusy = state === "recording" || state === "transcribing";
  const sizeClass = variant === "hero" ? "size-10" : "size-11";

  const ariaLabel =
    state === "recording" ? "Stop recording" :
    state === "transcribing" ? "Transcribing" :
    "Start voice input";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || state === "transcribing"}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-sm transition",
        sizeClass,
        state === "recording"
          ? "bg-accent text-background hover:bg-accent/90"
          : state === "transcribing"
            ? "bg-muted text-muted-foreground"
            : state === "error"
              ? "border border-border bg-card text-muted-foreground hover:border-foreground"
              : "border border-border bg-background text-muted-foreground hover:border-foreground hover:text-foreground",
        className,
      )}
    >
      {state === "recording" && (
        <span aria-hidden className="absolute inset-0 rounded-sm bg-accent/40 animate-ping" />
      )}
      {state === "transcribing" ? (
        <Loader2 className="size-4 animate-spin" />
      ) : state === "error" ? (
        <MicOff className="size-4" />
      ) : (
        <Mic className={isBusy ? "size-4" : "size-4"} />
      )}
    </button>
  );
}
