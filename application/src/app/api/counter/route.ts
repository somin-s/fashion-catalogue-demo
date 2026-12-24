import { NextResponse } from "next/server";
import { ollamaUp } from "@/lib/ai/client";
import {
  altCounter,
  objectionCounter,
  sizeFit,
  type AltReason,
} from "@/lib/ai/counter";
import { getProduct, getProducts } from "@/lib/data/products";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CounterRequest {
  type?: "size" | "alternative" | "objection";
  // size + alternative
  productSlug?: string;
  askedSize?: string;
  // size
  referenceBrand?: string;
  referenceSize?: string;
  // alternative
  reason?: AltReason;
  // objection
  cart?: { sku: string; qty: number; unitPrice: number }[];
}

export async function POST(req: Request) {
  let body: CounterRequest = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid-json" }, { status: 400 });
  }

  // ── M7c · Objection — pure deterministic, no Ollama dependency ─────────
  if (body.type === "objection") {
    const items = Array.isArray(body.cart) ? body.cart : [];
    const catalog = await getProducts();
    return NextResponse.json({ type: "objection", data: objectionCounter(items, catalog) });
  }

  // M7a + M7b need Ollama
  if (!(await ollamaUp())) {
    return NextResponse.json(
      {
        error: "ollama-down",
        detail:
          "Ollama isn't responding on OLLAMA_HOST. Start it with `ollama serve` and ensure llama3.1:8b is pulled.",
      },
      { status: 503 },
    );
  }

  // ── M7a · Size fit ─────────────────────────────────────────────────────
  if (body.type === "size") {
    if (!body.productSlug || !body.askedSize) {
      return NextResponse.json(
        { error: "missing-fields", detail: "Need productSlug + askedSize for type=size." },
        { status: 400 },
      );
    }
    const product = await getProduct(body.productSlug);
    if (!product) return NextResponse.json({ error: "no-such-product" }, { status: 404 });
    try {
      const data = await sizeFit(
        product,
        body.askedSize,
        body.referenceBrand,
        body.referenceSize,
      );
      return NextResponse.json({ type: "size", data });
    } catch (err) {
      return NextResponse.json(
        { error: "counter-failed", detail: err instanceof Error ? err.message : String(err) },
        { status: 500 },
      );
    }
  }

  // ── M7b · Alternative ──────────────────────────────────────────────────
  if (body.type === "alternative") {
    if (!body.productSlug || !body.reason) {
      return NextResponse.json(
        { error: "missing-fields", detail: "Need productSlug + reason for type=alternative." },
        { status: 400 },
      );
    }
    const product = await getProduct(body.productSlug);
    if (!product) return NextResponse.json({ error: "no-such-product" }, { status: 404 });
    const catalog = await getProducts();
    try {
      const data = await altCounter(product, catalog, body.reason, body.askedSize);
      return NextResponse.json({ type: "alternative", data });
    } catch (err) {
      return NextResponse.json(
        { error: "counter-failed", detail: err instanceof Error ? err.message : String(err) },
        { status: 500 },
      );
    }
  }

  return NextResponse.json(
    { error: "invalid-type", detail: "type must be size | alternative | objection" },
    { status: 400 },
  );
}
