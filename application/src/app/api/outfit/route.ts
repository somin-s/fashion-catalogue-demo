import { NextResponse } from "next/server";
import { ollamaUp } from "@/lib/ai/client";
import { outfitFromAnchor } from "@/lib/ai/outfit";
import { getProduct, getProducts } from "@/lib/data/products";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface OutfitRequest {
  /** Anchor mode — slug of the piece to build an outfit around. */
  anchor?: string;
  /** SKUs already in the bag — excluded from candidates. */
  cartSkus?: string[];
  /** Brief mode (M8b) — covered via M5b PDF drop in v1. */
  brief?: string;
}

export async function POST(req: Request) {
  let body: OutfitRequest = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid-json" }, { status: 400 });
  }

  if (!body.anchor && !body.brief) {
    return NextResponse.json(
      { error: "missing-field", detail: "Provide anchor (slug) or brief (text)." },
      { status: 400 },
    );
  }

  if (body.brief && !body.anchor) {
    return NextResponse.json(
      {
        error: "brief-mode-deferred",
        detail:
          "NL brief mode lives in the M5b PDF-drop path for v1 — drop outfit-brief-provence.pdf on the stylist panel.",
      },
      { status: 501 },
    );
  }

  if (!(await ollamaUp())) {
    return NextResponse.json(
      {
        error: "ollama-down",
        detail: "Ollama isn't responding on OLLAMA_HOST. Start it with `ollama serve`.",
      },
      { status: 503 },
    );
  }

  const anchor = await getProduct(body.anchor!);
  if (!anchor) {
    return NextResponse.json({ error: "no-such-anchor" }, { status: 404 });
  }
  const catalog = await getProducts();

  try {
    const data = await outfitFromAnchor(anchor, catalog, body.cartSkus ?? []);
    return NextResponse.json({ mode: "anchor", data });
  } catch (err) {
    return NextResponse.json(
      { error: "outfit-failed", detail: err instanceof Error ? err.message : String(err) },
      { status: 500 },
    );
  }
}
