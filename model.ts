interface Product {
  name: string
  category: string
  sizes: { name: string; inStock: boolean }[]
  priceEur: number
  fabric: { composition: string }
  colours: { name: string }[]
  inStock: boolean
}

export interface ShopFilters {
  category?: string;
  size?: string;
  /** Bucket label from PLP UI: "Under €150" / "€150 – €300" / "€300 – €500" / "€500+" */
  priceBucket?: string;
  fabric?: string;
  colour?: string;
  inStock?: boolean;
}

const PRICE_RANGES: Record<string, { min: number; max: number }> = {
  "Under €150": { min: 0, max: 150 },
  "€150 – €300": { min: 150, max: 300 },
  "€300 – €500": { min: 300, max: 500 },
  "€500+": { min: 500, max: Infinity },
};

export function filterProducts(products: Product[], filters: ShopFilters): Product[] {
  return products.filter((p) => {
    if (filters.category && p.category !== filters.category) return false;
    if (filters.size && !p.sizes.some((s) => s.name === filters.size && s.inStock))
      return false;
    if (filters.priceBucket) {
      const range = PRICE_RANGES[filters.priceBucket];
      if (range && (p.priceEur < range.min || p.priceEur >= range.max)) return false;
    }
    if (filters.fabric) {
      const f = filters.fabric.toLowerCase();
      if (!p.fabric.composition.toLowerCase().includes(f)) return false;
    }
    if (filters.colour) {
      const c = filters.colour.toLowerCase();
      if (!p.colours.some((col) => col.name.toLowerCase().includes(c))) return false;
    }
    if (filters.inStock && !p.inStock) return false;
    return true;
  });
}
