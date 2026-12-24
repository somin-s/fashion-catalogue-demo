"use client";

import { cn } from "@/lib/utils";

interface WaveformProps {
  active: boolean;
  className?: string;
}

/**
 * Decorative animated bars while the user speaks. Pure CSS — no audio analysis,
 * no MediaStream reading. Just a visual hint that the mic is hot.
 */
export default function Waveform({ active, className }: WaveformProps) {
  if (!active) return null;
  return (
    <div
      className={cn("inline-flex items-center gap-0.5", className)}
      aria-hidden="true"
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className="block w-0.5 rounded-full bg-current"
          style={{
            height: 6 + i * 3,
            animation: `wfPulse 0.85s ease-in-out ${i * 0.12}s infinite alternate`,
          }}
        />
      ))}
      <style>{`
        @keyframes wfPulse {
          from { transform: scaleY(0.45); }
          to   { transform: scaleY(1.15); }
        }
      `}</style>
    </div>
  );
}
