export interface CartItem {
  sku: string;
  size: string;
  colour?: string;
  qty: number;
}

export type Variant = Omit<CartItem, "qty">;

export function isCart(value: unknown): value is CartItem[] {
  return Array.isArray(value) && value.every(item =>
    item !== null && typeof item === "object" &&
    typeof item.sku === "string" && typeof item.size === "string" &&
    (item.colour === undefined || typeof item.colour === "string") &&
    Number.isSafeInteger(item.qty) && item.qty > 0
  );
}

export function changeQuantity(items: CartItem[], variant: Variant, qty: number): CartItem[] {
  if (!Number.isSafeInteger(qty) || qty < 0) return items;
  const matches = (item: CartItem) =>
    item.sku === variant.sku && item.size === variant.size && item.colour === variant.colour;
  if (qty === 0) return items.filter(item => !matches(item));
  return items.map(item => matches(item) ? { ...item, qty } : item);
}
