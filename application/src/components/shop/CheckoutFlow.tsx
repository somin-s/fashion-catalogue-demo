"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useCart } from "@/contexts/CartContext";
import { cn, formatPriceEur } from "@/lib/utils";
import type { Product } from "@/lib/utils/types";

const STEPS = ["Contact", "Shipping", "Payment"] as const;
type Step = (typeof STEPS)[number];

interface CheckoutFlowProps {
  productMap: Record<string, Product>;
}

export default function CheckoutFlow({ productMap }: CheckoutFlowProps) {
  const { items, clear } = useCart();
  const [step, setStep] = useState<Step>("Contact");
  const [placed, setPlaced] = useState<string | null>(null);

  const lines = useMemo(
    () => items.map((it) => ({ ...it, product: productMap[it.sku] })).filter((l) => l.product),
    [items, productMap],
  );
  const subtotal = lines.reduce(
    (s, l) => (l.product ? s + l.product.priceEur * l.qty : s),
    0,
  );
  const shipping = subtotal === 0 || subtotal >= 200 ? 0 : 12;
  const total = subtotal + shipping;

  const idx = STEPS.indexOf(step);

  function next() {
    if (idx < STEPS.length - 1) setStep(STEPS[idx + 1]);
  }
  function back() {
    if (idx > 0) setStep(STEPS[idx - 1]);
  }
  function place() {
    const id = `SOL-${new Date().getFullYear()}-${Math.floor(Math.random() * 9000 + 1000)}`;
    setPlaced(id);
    clear();
  }

  if (placed) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <p className="text-[10px] uppercase tracking-[0.3em] text-accent">
          Merci · order placed
        </p>
        <h1 className="mt-4 font-display text-5xl italic tracking-tight">
          {placed}
        </h1>
        <p className="mx-auto mt-6 max-w-md text-sm leading-relaxed text-muted-foreground">
          A confirmation is on its way. Your pieces ship from Paris within two business days.
          Track everything in your account.
        </p>
        <div className="mt-10 flex justify-center gap-6 text-xs uppercase tracking-[0.25em]">
          <Link href="/account" className="hover:text-accent">Account →</Link>
          <Link href="/shop" className="text-muted-foreground hover:text-foreground">
            Keep browsing
          </Link>
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="font-display text-4xl italic tracking-tight">
          Nothing to check out
        </h1>
        <p className="mt-4 text-sm text-muted-foreground">
          Your bag is empty. Browse the shop to fill it.
        </p>
        <Link
          href="/shop"
          className="mt-8 inline-block text-xs uppercase tracking-[0.25em] hover:text-accent"
        >
          Browse the shop →
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <div className="border-b border-border pb-6">
        <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
          Checkout
        </p>
        <h1 className="mt-2 font-display text-4xl italic tracking-tight">Finish up</h1>
      </div>

      {/* Stepper */}
      <ol className="mt-8 flex gap-6 text-[11px] uppercase tracking-[0.25em]">
        {STEPS.map((s, i) => (
          <li key={s} className="flex items-center gap-3">
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full border text-xs",
                i < idx
                  ? "border-foreground bg-foreground text-background"
                  : i === idx
                    ? "border-foreground text-foreground"
                    : "border-border text-muted-foreground",
              )}
            >
              {i < idx ? "✓" : i + 1}
            </span>
            <span className={cn(i === idx ? "text-foreground" : "text-muted-foreground")}>
              {s}
            </span>
            {i < STEPS.length - 1 && (
              <span aria-hidden="true" className="ml-3 h-px w-8 bg-border" />
            )}
          </li>
        ))}
      </ol>

      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_360px]">
        {/* Step body */}
        <div className="space-y-6">
          {step === "Contact" && <ContactStep />}
          {step === "Shipping" && <ShippingStep />}
          {step === "Payment" && <PaymentStep />}

          <div className="flex items-center justify-between pt-6">
            <button
              type="button"
              onClick={back}
              disabled={idx === 0}
              className={cn(
                "text-xs uppercase tracking-[0.25em]",
                idx === 0
                  ? "text-muted-foreground/40"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              ← Back
            </button>
            {step !== "Payment" ? (
              <button
                type="button"
                onClick={next}
                className="rounded-sm bg-foreground px-8 py-3 text-xs uppercase tracking-[0.3em] text-background hover:bg-foreground/90"
              >
                Continue
              </button>
            ) : (
              <button
                type="button"
                onClick={place}
                className="rounded-sm bg-accent px-8 py-3 text-xs uppercase tracking-[0.3em] text-background hover:bg-accent/90"
              >
                Place order · {formatPriceEur(total)}
              </button>
            )}
          </div>
        </div>

        {/* Order summary */}
        <aside className="self-start border border-border bg-card p-6 lg:sticky lg:top-24">
          <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            In your bag
          </p>
          <ul className="mt-4 space-y-3 text-sm">
            {lines.map(
              (l) =>
                l.product && (
                  <li
                    key={`${l.sku}-${l.size}`}
                    className="flex justify-between gap-3"
                  >
                    <span className="line-clamp-1">
                      {l.product.title}{" "}
                      <span className="text-muted-foreground">
                        · {l.size} × {l.qty}
                      </span>
                    </span>
                    <span className="shrink-0 text-muted-foreground">
                      {formatPriceEur(l.product.priceEur * l.qty)}
                    </span>
                  </li>
                ),
            )}
          </ul>
          <dl className="mt-6 space-y-3 border-t border-border pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Subtotal</dt>
              <dd>{formatPriceEur(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Shipping</dt>
              <dd>{shipping === 0 ? "Free" : formatPriceEur(shipping)}</dd>
            </div>
            <div className="flex justify-between border-t border-border pt-3 text-base">
              <dt>Total</dt>
              <dd className="font-display tracking-tight">{formatPriceEur(total)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}

function Field({
  label,
  type = "text",
  placeholder,
  autoComplete,
  className,
}: {
  label: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
        {label}
      </span>
      <input
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="mt-2 w-full border-b border-border bg-transparent py-2 text-sm outline-none focus:border-foreground"
      />
    </label>
  );
}

function ContactStep() {
  return (
    <div className="space-y-6">
      <h2 className="font-display text-2xl italic tracking-tight">Contact</h2>
      <Field label="Email" type="email" placeholder="demo@example.invalid" autoComplete="email" />
      <Field label="Phone (optional)" type="tel" autoComplete="tel" />
      <p className="text-[11px] italic text-muted-foreground">
        We&apos;ll send order updates here. No marketing without your nod.
      </p>
    </div>
  );
}

function ShippingStep() {
  return (
    <div className="space-y-6">
      <h2 className="font-display text-2xl italic tracking-tight">Ship to</h2>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="First name" autoComplete="given-name" />
        <Field label="Last name" autoComplete="family-name" />
      </div>
      <Field label="Address" autoComplete="street-address" />
      <Field label="Apartment, suite (optional)" />
      <div className="grid gap-6 sm:grid-cols-[1fr_140px_180px]">
        <Field label="City" autoComplete="address-level2" />
        <Field label="Postal code" autoComplete="postal-code" />
        <Field label="Country" placeholder="France" autoComplete="country-name" />
      </div>
    </div>
  );
}

function PaymentStep() {
  return (
    <div className="space-y-6">
      <h2 className="font-display text-2xl italic tracking-tight">Payment</h2>
      <Field label="Card number" placeholder="•••• •••• •••• ••••" autoComplete="cc-number" />
      <div className="grid gap-6 sm:grid-cols-[1fr_140px]">
        <Field label="Expiry" placeholder="MM / YY" autoComplete="cc-exp" />
        <Field label="CVV" placeholder="•••" autoComplete="cc-csc" />
      </div>
      <Field label="Name on card" autoComplete="cc-name" />
      <p className="text-[11px] italic text-muted-foreground">
        ⏵ Demo checkout — no card is charged. Real payment lands in v2.
      </p>
    </div>
  );
}
