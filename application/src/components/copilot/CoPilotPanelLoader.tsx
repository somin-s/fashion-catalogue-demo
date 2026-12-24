import CoPilotPanel from "./CoPilotPanel";
import { getProducts } from "@/lib/data/products";
import { getLooks } from "@/lib/data/looks";

/**
 * Server wrapper — reads catalog + looks once on the server and ships them
 * as props to the client panel. Keeps the products JSON out of the public
 * /api surface and lets the panel reference inline cards by slug without a
 * round-trip per mention.
 */
export default async function CoPilotPanelLoader() {
  const [products, looks] = await Promise.all([getProducts(), getLooks()]);
  return <CoPilotPanel products={products} looks={looks} />;
}
