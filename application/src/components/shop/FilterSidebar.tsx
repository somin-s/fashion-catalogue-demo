"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useCallback } from "react";

const SIZES = ["XS", "S", "M", "L", "34", "36", "38", "40", "42", "36", "37", "38", "39", "40"];
const PRICE_BUCKETS = [
  { label: "Under €150", min: 0,   max: 150 },
  { label: "€150 – €300", min: 150, max: 300 },
  { label: "€300 – €500", min: 300, max: 500 },
  { label: "€500+",       min: 500, max: 10000 },
];
const FABRICS = [
  "linen", "cotton", "silk", "wool", "cashmere", "leather", "viscose",
];
const COLOURS = [
  { name: "Ink",       hex: "#1A1A1A" },
  { name: "Cream",     hex: "#F5EFE6" },
  { name: "Rouge",     hex: "#B23A48" },
  { name: "Sand",      hex: "#D9CFC1" },
  { name: "Camel",     hex: "#A8794A" },
  { name: "Marine",    hex: "#1F3A5F" },
];

export default function FilterSidebar() {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();

  const setParam = useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(params);
      if (value === null || value === "") next.delete(key);
      else next.set(key, value);
      router.replace(`${path}?${next.toString()}`, { scroll: false });
    },
    [params, path, router]
  );

  const togglePriceBucket = (label: string) => {
    const current = params.get("price");
    setParam("price", current === label ? null : label);
  };
  const toggleFabric = (f: string) => {
    const current = params.get("fabric");
    setParam("fabric", current === f ? null : f);
  };
  const toggleColour = (c: string) => {
    const current = params.get("colour");
    setParam("colour", current === c ? null : c);
  };
  const toggleSize = (s: string) => {
    const current = params.get("size");
    setParam("size", current === s ? null : s);
  };
  const toggleInStock = () => {
    const current = params.get("inStock");
    setParam("inStock", current === "true" ? null : "true");
  };

  const selectedPrice = params.get("price");
  const selectedFabric = params.get("fabric");
  const selectedColour = params.get("colour");
  const selectedSize = params.get("size");
  const inStockOnly = params.get("inStock") === "true";

  return (
    <aside className="sticky top-32 space-y-8 self-start">
      <div>
        <p className="text-xs uppercase tracking-[0.25em] text-foreground">Size</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[...new Set(SIZES)].map((s) => (
            <button
              key={s}
              onClick={() => toggleSize(s)}
              className={`rounded-sm border px-2.5 py-1 text-xs transition ${
                selectedSize === s
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-foreground hover:border-foreground"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-xs uppercase tracking-[0.25em] text-foreground">Price</p>
        <ul className="mt-3 space-y-1.5">
          {PRICE_BUCKETS.map((b) => (
            <li key={b.label}>
              <button
                onClick={() => togglePriceBucket(b.label)}
                className={`text-sm ${
                  selectedPrice === b.label
                    ? "text-foreground underline underline-offset-4"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {b.label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="text-xs uppercase tracking-[0.25em] text-foreground">Fabric</p>
        <ul className="mt-3 space-y-1.5">
          {FABRICS.map((f) => (
            <li key={f}>
              <button
                onClick={() => toggleFabric(f)}
                className={`text-sm capitalize ${
                  selectedFabric === f
                    ? "text-foreground underline underline-offset-4"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {f}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="text-xs uppercase tracking-[0.25em] text-foreground">Colour</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {COLOURS.map((c) => (
            <button
              key={c.name}
              onClick={() => toggleColour(c.name)}
              aria-label={c.name}
              title={c.name}
              className={`h-7 w-7 rounded-full border transition ${
                selectedColour === c.name
                  ? "border-foreground ring-2 ring-foreground/30"
                  : "border-border"
              }`}
              style={{ backgroundColor: c.hex }}
            />
          ))}
        </div>
      </div>

      <div>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={toggleInStock}
            className="h-4 w-4 accent-foreground"
          />
          <span className="text-sm text-foreground">In stock only</span>
        </label>
      </div>
    </aside>
  );
}
