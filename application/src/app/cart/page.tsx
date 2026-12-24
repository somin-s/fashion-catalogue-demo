import CartView from "@/components/shop/CartView";
import { getProducts } from "@/lib/data/products";

export default async function CartPage() {
  const products = await getProducts();
  const productMap = Object.fromEntries(products.map((p) => [p.slug, p]));
  return <CartView productMap={productMap} />;
}
