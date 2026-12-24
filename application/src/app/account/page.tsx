import Link from "next/link";
import SafeImage from "@/components/ui/SafeImage";
import RmaDropZone from "@/components/shop/RmaDropZone";
import PersonaSync from "@/components/shop/PersonaSync";
import { getCustomer, getCustomers } from "@/lib/data/customers";
import { getOrdersForCustomer } from "@/lib/data/orders";
import { getProducts } from "@/lib/data/products";
import { formatPriceEur } from "@/lib/utils";

const STATUS_TONE: Record<string, string> = {
  placed: "text-muted-foreground",
  shipped: "text-accent",
  delivered: "text-foreground",
  returned: "text-muted-foreground line-through",
};

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const requestedId = typeof sp.as === "string" ? sp.as : undefined;

  const customers = await getCustomers();
  const customer =
    (requestedId ? await getCustomer(requestedId) : undefined) ?? customers[0];
  if (!customer) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center text-sm text-muted-foreground">
        No customer profile available.
      </div>
    );
  }

  const [orders, products] = await Promise.all([
    getOrdersForCustomer(customer.id),
    getProducts(),
  ]);
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const saved = (customer.history?.saved ?? [])
    .map((slug: string) => bySlug.get(slug))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <PersonaSync customerId={customer.id} />
      {/* Header — persona switch */}
      <div className="flex flex-wrap items-end justify-between gap-6 border-b border-border pb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
            Account · {customer.email}
          </p>
          <h1 className="mt-2 font-display text-5xl italic tracking-tight">
            Bonjour, {customer.name.split(" ")[0]}
          </h1>
          {customer.history?.sizeReferenceBrand && (
            <p className="mt-3 text-xs text-muted-foreground">
              Size reference: {customer.history.sizeReferenceBrand}{" "}
              {customer.history.sizeReferenceSize}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {customers.map((c) => (
            <Link
              key={c.id}
              href={`/account?as=${c.id}`}
              className={
                c.id === customer.id
                  ? "rounded-full border border-foreground bg-foreground px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-background"
                  : "rounded-full border border-border bg-card px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-muted-foreground hover:border-foreground hover:text-foreground"
              }
            >
              {c.name.split(" ")[0]}
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_360px]">
        <div className="space-y-12">
          {/* Orders */}
          <section>
            <h2 className="font-display text-3xl italic tracking-tight">Orders</h2>
            {orders.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">
                No orders yet. Browse the{" "}
                <Link href="/shop" className="underline">shop</Link>.
              </p>
            ) : (
              <ul className="mt-6 divide-y divide-border border-y border-border">
                {orders.map((o) => (
                  <li key={o.id} className="grid gap-3 py-6 sm:grid-cols-[1fr_auto]">
                    <div>
                      <div className="flex items-baseline gap-3">
                        <p className="font-display text-lg tracking-tight">{o.id}</p>
                        <p
                          className={`text-[11px] uppercase tracking-[0.2em] ${STATUS_TONE[o.status] ?? "text-muted-foreground"}`}
                        >
                          {o.status}
                        </p>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Placed {o.date}
                        {o.shippedDate && ` · shipped ${o.shippedDate}`}
                        {o.deliveredDate && ` · delivered ${o.deliveredDate}`}
                      </p>
                      <ul className="mt-3 space-y-1 text-sm">
                        {o.items.map((it, i) => {
                          const p = bySlug.get(it.sku);
                          return (
                            <li key={`${it.sku}-${i}`} className="text-muted-foreground">
                              {p ? (
                                <Link
                                  href={`/p/${p.slug}`}
                                  className="text-foreground hover:text-accent"
                                >
                                  {p.title}
                                </Link>
                              ) : (
                                it.sku
                              )}
                              <span className="ml-2 text-xs">
                                · size {it.size} × {it.qty}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                    <p className="self-start font-display text-lg tracking-tight sm:text-right">
                      {formatPriceEur(o.total)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* RMA drop zone */}
          <section>
            <h2 className="font-display text-3xl italic tracking-tight">Need a return?</h2>
            <p className="mt-3 max-w-md text-sm text-muted-foreground">
              Drop the receipt PDF or a photo of the piece. The stylist reads it and
              picks the right resolution.
            </p>
            <div className="mt-6">
              <RmaDropZone products={products} />
            </div>
          </section>
        </div>

        {/* Saved looks */}
        <aside className="self-start lg:sticky lg:top-24">
          <h2 className="font-display text-2xl italic tracking-tight">Saved</h2>
          {saved.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Nothing saved yet.
            </p>
          ) : (
            <ul className="mt-6 space-y-5">
              {saved.map((p) => (
                <li key={p.id} className="flex gap-4">
                  <Link
                    href={`/p/${p.slug}`}
                    className="relative block size-20 shrink-0 overflow-hidden bg-secondary"
                  >
                    {p.images[0] && (
                      <SafeImage
                        src={p.images[0]}
                        alt={p.title}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    )}
                  </Link>
                  <div className="flex flex-col">
                    <Link
                      href={`/p/${p.slug}`}
                      className="font-display leading-tight tracking-tight hover:text-accent"
                    >
                      {p.title}
                    </Link>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {p.priceDisplay}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-8 border-t border-border pt-4 text-[10px] uppercase tracking-[0.25em] text-accent">
            ⏵ &ldquo;Since last time&rdquo; rail arrives in M9b
          </p>
        </aside>
      </div>
    </div>
  );
}
