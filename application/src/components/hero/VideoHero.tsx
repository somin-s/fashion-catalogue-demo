import Link from "next/link";
import IntersectionVideo from "./IntersectionVideo";
import SearchInput from "@/components/shop/SearchInput";

interface VideoHeroProps {
  src: string;
  poster?: string;
  eyebrow?: string;
  headline: React.ReactNode;
  subhead?: string;
  /** Show the NL search bar — landing usage. Default false. */
  withSearch?: boolean;
}

export default function VideoHero({
  src,
  poster,
  eyebrow,
  headline,
  subhead,
  withSearch = false,
}: VideoHeroProps) {
  return (
    <section className="relative h-[88vh] min-h-[640px] w-full overflow-hidden bg-foreground">
      <IntersectionVideo
        src={src}
        poster={poster}
        className="absolute inset-0 h-full w-full"
      />
      {/* Soft dark gradient for legibility */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-foreground/30 via-foreground/10 to-foreground/55"
        aria-hidden
      />

      <div className="relative z-10 flex h-full flex-col items-center justify-end pb-20 text-center text-background">
        {eyebrow && (
          <p className="text-[10px] uppercase tracking-[0.4em] text-background/80">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-5 max-w-3xl px-6 font-display text-6xl font-normal italic leading-[1.05] tracking-tight sm:text-7xl">
          {headline}
        </h1>
        {subhead && (
          <p className="mt-5 max-w-xl px-6 text-sm text-background/85">{subhead}</p>
        )}
        {withSearch && (
          <div className="mt-8 w-full px-6">
            <div className="mx-auto flex justify-center">
              <SearchInput
                variant="hero"
                placeholder="Garden wedding in Provence, July, not white…"
              />
            </div>
          </div>
        )}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3 px-6">
          <Link
            href="/shop"
            className="rounded-sm bg-background px-6 py-3 text-xs uppercase tracking-[0.2em] text-foreground transition hover:bg-background/90"
          >
            Shop the season
          </Link>
          <Link
            href="/lookbook"
            className="rounded-sm border border-background/40 px-6 py-3 text-xs uppercase tracking-[0.2em] text-background transition hover:border-background"
          >
            See the lookbook
          </Link>
        </div>
      </div>
    </section>
  );
}
