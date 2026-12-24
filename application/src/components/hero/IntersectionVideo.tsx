"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface IntersectionVideoProps {
  src: string;
  webmSrc?: string;
  poster?: string;
  className?: string;
  /** Aspect ratio class — e.g. "aspect-[16/9]" or "aspect-[4/5]". Optional. */
  aspectClassName?: string;
}

/**
 * Native <video> that autoplays muted/in-line only when intersecting the viewport.
 * Pauses off-screen to save CPU + battery on long pages with multiple scenes.
 *
 * If the file at `src` is missing (e.g. before `download-hero-videos.mjs` runs),
 * the component renders the poster image as a still — never a broken player.
 */
export default function IntersectionVideo({
  src,
  webmSrc,
  poster,
  className,
  aspectClassName,
}: IntersectionVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [errored, setErrored] = useState(false);

  useEffect(() => {
    const node = videoRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            node.play().catch(() => {
              // Autoplay can be blocked; ignore — poster keeps the layout intact.
            });
          } else {
            node.pause();
          }
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (errored || !src) {
    // File missing — fall back to poster image as a still.
    return (
      <div
        className={cn("relative w-full overflow-hidden bg-secondary", aspectClassName, className)}
        aria-hidden
      >
        {poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={poster} alt="" className="h-full w-full object-cover" />
        ) : null}
      </div>
    );
  }

  return (
    <div className={cn("relative w-full overflow-hidden bg-secondary", aspectClassName, className)}>
      <video
        ref={videoRef}
        muted
        playsInline
        loop
        preload="metadata"
        poster={poster}
        className="h-full w-full object-cover"
        onError={() => setErrored(true)}
      >
        {webmSrc && <source src={webmSrc} type="video/webm" />}
        <source src={src} type="video/mp4" />
      </video>
    </div>
  );
}
