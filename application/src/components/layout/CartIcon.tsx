"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/contexts/CartContext";

export default function CartIcon() {
  const { count } = useCart();
  return (
    <Link
      href="/cart"
      aria-label={`Panier${count > 0 ? `, ${count} items` : ""}`}
      className="relative inline-flex items-center justify-center rounded-sm p-2 text-foreground hover:bg-secondary"
    >
      <ShoppingBag className="h-5 w-5" />
      {count > 0 && (
        <span className="absolute -right-1 -top-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-medium text-accent-foreground">
          {count}
        </span>
      )}
    </Link>
  );
}
