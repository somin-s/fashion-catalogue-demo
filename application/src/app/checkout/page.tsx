import CheckoutFlow from "@/components/shop/CheckoutFlow";
import { getProducts } from "@/lib/data/products";

export default async function CheckoutPage() {
  const products = await getProducts();
  const productMap = Object.fromEntries(products.map((p) => [p.slug, p]));
  return <CheckoutFlow productMap={productMap} />;
}
