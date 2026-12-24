import Link from "next/link";

/**
 * 404 page. Branded, calm, hands the user three productive doors:
 * back to home, into the shop, or to the stylist panel (via the standard FAB).
 */
export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center">
      <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
        404 · not here
      </p>
      <h1 className="mt-4 font-display text-6xl italic tracking-tight">
        That page slipped the rack.
      </h1>
      <p className="mx-auto mt-5 max-w-md text-sm leading-relaxed text-muted-foreground">
        The piece you were looking at may have sold out, moved, or never existed. Three
        productive doors below.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-sm bg-foreground px-6 py-3 text-xs uppercase tracking-[0.25em] text-background hover:bg-foreground/90"
        >
          Back to home
        </Link>
        <Link
          href="/shop"
          className="rounded-sm border border-border px-6 py-3 text-xs uppercase tracking-[0.25em] text-foreground hover:border-foreground"
        >
          Browse the shop
        </Link>
        <Link
          href="/lookbook"
          className="rounded-sm border border-border px-6 py-3 text-xs uppercase tracking-[0.25em] text-foreground hover:border-foreground"
        >
          See the lookbook
        </Link>
      </div>
    </div>
  );
}
