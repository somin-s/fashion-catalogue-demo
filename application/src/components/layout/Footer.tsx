import Link from "next/link";

const SECTIONS = [
  {
    title: "Shop",
    links: [
      { href: "/shop/dresses", label: "Dresses" },
      { href: "/shop/tops", label: "Tops" },
      { href: "/shop/bottoms", label: "Bottoms" },
      { href: "/shop/knitwear", label: "Knitwear" },
      { href: "/shop/outerwear", label: "Outerwear" },
      { href: "/shop/shoes", label: "Shoes" },
      { href: "/shop/accessories", label: "Accessories" },
    ],
  },
  {
    title: "House",
    links: [
      { href: "/lookbook", label: "Lookbook" },
      { href: "/account", label: "Account" },
      { href: "#", label: "Atelier" },
      { href: "#", label: "Stockists" },
    ],
  },
  {
    title: "Service",
    links: [
      { href: "/account", label: "Orders & returns" },
      { href: "#", label: "Size guide" },
      { href: "#", label: "Care notes" },
      { href: "#", label: "Contact" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-border bg-foreground text-background">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-16 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="font-display text-3xl italic">Solène</p>
          <p className="mt-3 text-sm text-background/70">
            Tell us where you&apos;re going. We&apos;ll dress you.
          </p>
          <p className="mt-6 text-xs uppercase tracking-[0.25em] text-background/50">
            Paris · Été 2026
          </p>
        </div>
        {SECTIONS.map((s) => (
          <div key={s.title}>
            <p className="text-xs uppercase tracking-[0.25em] text-background/50">
              {s.title}
            </p>
            <ul className="mt-4 space-y-2">
              {s.links.map((l) => (
                <li key={l.label}>
                  <Link
                    href={l.href}
                    className="text-sm text-background/80 hover:text-background"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-background/15">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-6 py-5 text-[10px] uppercase tracking-[0.25em] text-background/50 sm:flex-row">
          <span>© Solène 2026 — Sibling of Voltora</span>
          <span>An AI stylist showcase · Demo only</span>
        </div>
      </div>
    </footer>
  );
}
