import { Skeleton } from "@/components/ui/skeleton";

/**
 * Loading placeholders shaped like the cards they'll become. Used during
 * Ollama calls (2–4s on a laptop) so the user sees structure instead of
 * a flat "Asking the stylist…" line.
 */

export function SizeFitSkeleton() {
  return (
    <div className="space-y-3 rounded-sm border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-5 w-20" />
      </div>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
    </div>
  );
}

export function AltCounterSkeleton() {
  return (
    <div className="space-y-3 rounded-sm border border-border bg-background p-4">
      <Skeleton className="h-3 w-40" />
      <Skeleton className="h-3 w-56" />
      <ul className="space-y-3">
        {[0, 1, 2].map((i) => (
          <li
            key={i}
            className="flex gap-3 rounded-sm border border-border bg-card p-3"
          >
            <Skeleton className="size-20 shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-7 w-20" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function OutfitAnchorSkeleton() {
  return (
    <div className="space-y-3 rounded-sm border border-border bg-background p-4">
      <Skeleton className="h-3 w-44" />
      <ul className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <li key={i} className="rounded-sm border border-border bg-card p-2">
            <Skeleton className="aspect-[4/5] w-full" />
            <Skeleton className="mt-2 h-3 w-12" />
            <Skeleton className="mt-1 h-4 w-full" />
            <Skeleton className="mt-1 h-3 w-3/4" />
          </li>
        ))}
      </ul>
      <Skeleton className="h-10 w-full" />
    </div>
  );
}

export function RecommendRailSkeleton({ layout = "row" }: { layout?: "row" | "grid" }) {
  const isGrid = layout === "grid";
  return (
    <ul
      className={
        isGrid
          ? "mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3"
          : "grid grid-cols-3 gap-2"
      }
    >
      {[0, 1, 2].map((i) => (
        <li
          key={i}
          className={isGrid ? "" : "rounded-sm border border-border bg-card p-2"}
        >
          <Skeleton className="aspect-[4/5] w-full" />
          <Skeleton className={isGrid ? "mt-3 h-5 w-2/3" : "mt-2 h-4 w-full"} />
          <Skeleton className={isGrid ? "mt-2 h-3 w-1/3" : "mt-1 h-3 w-1/2"} />
          <Skeleton className={isGrid ? "mt-3 h-4 w-full" : "mt-1 h-3 w-3/4"} />
        </li>
      ))}
    </ul>
  );
}
