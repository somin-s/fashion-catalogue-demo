import { NextResponse } from "next/server";
import { ollamaUp } from "@/lib/ai/client";
import { coldStartRecommend, warmContextRecommend } from "@/lib/ai/recommend";
import { getCustomer } from "@/lib/data/customers";
import { getProducts } from "@/lib/data/products";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RecommendRequest {
  mode?: "cold-start" | "warm-context";
  query?: string;
  customerId?: string;
}

export async function POST(req: Request) {
  let body: RecommendRequest = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid-json" }, { status: 400 });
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

  const catalog = await getProducts();

  if (body.mode === "cold-start") {
    const query = (body.query ?? "").trim();
    if (!query) {
      return NextResponse.json(
        { error: "missing-field", detail: "Need query for mode=cold-start." },
        { status: 400 },
      );
    }
    try {
      const data = await coldStartRecommend(query, catalog);
      return NextResponse.json({ data });
    } catch (err) {
      return NextResponse.json(
        { error: "recommend-failed", detail: err instanceof Error ? err.message : String(err) },
        { status: 500 },
      );
    }
  }

  if (body.mode === "warm-context") {
    if (!body.customerId) {
      return NextResponse.json(
        { error: "missing-field", detail: "Need customerId for mode=warm-context." },
        { status: 400 },
      );
    }
    const customer = await getCustomer(body.customerId);
    if (!customer) {
      return NextResponse.json({ error: "no-such-customer" }, { status: 404 });
    }
    try {
      const data = await warmContextRecommend(customer, catalog);
      return NextResponse.json({ data });
    } catch (err) {
      return NextResponse.json(
        { error: "recommend-failed", detail: err instanceof Error ? err.message : String(err) },
        { status: 500 },
      );
    }
  }

  return NextResponse.json(
    { error: "invalid-mode", detail: "mode must be cold-start or warm-context" },
    { status: 400 },
  );
}
