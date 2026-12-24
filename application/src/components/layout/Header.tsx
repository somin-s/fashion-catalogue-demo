import Link from "next/link";
import { User } from "lucide-react";
import CartIcon from "./CartIcon";
import SearchInput from "@/components/shop/SearchInput";
import { getCategories } from "@/lib/data/products";

const STATIC_LINKS = [
  { href: "/shop", label: "Shop" },
  { href: "/lookbook", label: "Lookbook" },
];

export default async function Header() {
  const categories = await getCategories();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      {/* Top utility strip */}
      <div className="border-b border-border/60 bg-foreground text-background">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-1.5 text-[10px] uppercase tracking-[0.25em]">
          <span>Complimentary shipping over €250 — within EU</span>
          <span className="hidden sm:inline">Made in France · Quiet confidence</span>
        </div>
      </div>

      {/* Main row */}
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-6 py-4">
        {/* Wordmark */}
        <Link href="/" className="flex shrink-0 items-end gap-2">
          <span className="font-display text-3xl tracking-tight italic">Solène</span>
          <span className="hidden text-[10px] uppercase tracking-[0.25em] text-muted-foreground sm:inline">
            Paris
          </span>
        </Link>

        {/* Primary nav */}
        <nav className="hidden flex-1 items-center gap-6 lg:flex">
          {STATIC_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-xs uppercase tracking-[0.18em] text-foreground hover:text-accent"
            >
              {l.label}
            </Link>
          ))}
          <span className="text-muted-foreground/40">·</span>
          {categories.slice(0, 5).map((c) => (
            <Link
              key={c.slug}
              href={`/shop/${c.slug}`}
              className="text-xs uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground"
            >
              {c.label}
            </Link>
          ))}
        </nav>

        {/* Right rail */}
        <div className="ml-auto flex items-center gap-1">
          {/* NL search — POSTs to /api/search via /shop?q=… */}
          <div className="hidden md:block">
            <SearchInput />
          </div>
          <Link
            href="/account"
            aria-label="Account"
            className="inline-flex items-center justify-center rounded-sm p-2 text-foreground hover:bg-secondary"
          >
            <User className="h-5 w-5" />
          </Link>
          <CartIcon />
        </div>
      </div>
    </header>
  );
}
