"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { CartItem } from "@/lib/utils/types";

const STORAGE_KEY = "solene:cart:v1";

interface CartContextValue {
  items: CartItem[];
  count: number;
  addItem: (item: CartItem) => void;
  updateQty: (sku: string, size: string, qty: number) => void;
  removeItem: (sku: string, size: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        // eslint-disable-next-line react-hooks/set-state-in-effect -- standard localStorage hydration pattern
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // ignore corrupt storage
    }
    setHydrated(true);
  }, []);

  // Persist
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage may be unavailable
    }
  }, [items, hydrated]);

  const addItem = useCallback((item: CartItem) => {
    setItems((current) => {
      const i = current.findIndex(
        (x) => x.sku === item.sku && x.size === item.size && x.colour === item.colour
      );
      if (i >= 0) {
        const next = [...current];
        next[i] = { ...next[i], qty: next[i].qty + item.qty };
        return next;
      }
      return [...current, item];
    });
  }, []);

  const updateQty = useCallback((sku: string, size: string, qty: number) => {
    setItems((current) => {
      if (qty <= 0) {
        return current.filter((x) => !(x.sku === sku && x.size === size));
      }
      return current.map((x) =>
        x.sku === sku && x.size === size ? { ...x, qty } : x
      );
    });
  }, []);

  const removeItem = useCallback((sku: string, size: string) => {
    setItems((current) =>
      current.filter((x) => !(x.sku === sku && x.size === size))
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const count = useMemo(() => items.reduce((s, x) => s + x.qty, 0), [items]);

  const value = useMemo(
    () => ({ items, count, addItem, updateQty, removeItem, clear }),
    [items, count, addItem, updateQty, removeItem, clear]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
