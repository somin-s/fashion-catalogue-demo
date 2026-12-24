import Link from "next/link";
import IntersectionVideo from "./IntersectionVideo";

interface VideoSceneProps {
  src: string;
  poster?: string;
  side: "left" | "right";
  eyebrow?: string;
  title: string;
  body: string;
  ctaLabel?: string;
  ctaHref?: string;
}

/**
 * Asymmetric editorial scene — video on one side, copy on the other.
 * Used down the landing page for the Rouje-style scrolling moments.
 */
export default function VideoScene({
  src,
  poster,
  side,
  eyebrow,
  title,
  body,
  ctaLabel,
  ctaHref,
}: VideoSceneProps) {
  const videoFirst = side === "left";
  return (
    <section className="mx-auto max-w-7xl px-6 py-20 sm:py-28">
      <div className="grid items-center gap-10 lg:grid-cols-12">
        <div
          className={`${videoFirst ? "lg:order-1" : "lg:order-2"} lg:col-span-7`}
        >
          <IntersectionVideo
            src={src}
            poster={poster}
            aspectClassName="aspect-[4/5] sm:aspect-[16/10]"
          />
        </div>
        <div
          className={`${videoFirst ? "lg:order-2" : "lg:order-1"} lg:col-span-5`}
        >
          {eyebrow && (
            <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
              {eyebrow}
            </p>
          )}
          <h2 className="mt-3 font-display text-4xl italic tracking-tight sm:text-5xl">
            {title}
          </h2>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-muted-foreground">
            {body}
          </p>
          {ctaLabel && ctaHref && (
            <Link
              href={ctaHref}
              className="mt-8 inline-block text-xs uppercase tracking-[0.25em] text-foreground hover:text-accent"
            >
              {ctaLabel} →
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
