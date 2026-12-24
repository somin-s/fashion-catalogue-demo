import Link from "next/link";
import type { CategoryDefinition } from "@/lib/utils/types";

interface CategoryChipsProps {
  categories: CategoryDefinition[];
}

export default function CategoryChips({ categories }: CategoryChipsProps) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
      {categories.map((c) => (
        <Link
          key={c.slug}
          href={`/shop/${c.slug}`}
          className="rounded-full border border-border bg-card px-4 py-1.5 text-xs uppercase tracking-[0.2em] text-foreground transition hover:border-foreground"
        >
          {c.label}
        </Link>
      ))}
    </div>
  );
}
