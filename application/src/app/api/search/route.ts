import { NextResponse } from "next/server";
import { ollamaUp } from "@/lib/ai/client";
import { parseQuery, parseRationale, scoreProducts } from "@/lib/ai/search";
import { getProducts } from "@/lib/data/products";

export const runtime = "nodejs"; // Ollama is local; no edge runtime
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { query?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid-json" }, { status: 400 });
  }

  const query = (body.query ?? "").trim();
  if (!query) {
    return NextResponse.json({ error: "empty-query" }, { status: 400 });
  }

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

  try {
    const [parsed, products] = await Promise.all([parseQuery(query), getProducts()]);
    const scored = scoreProducts(products, parsed, 12);

    return NextResponse.json({
      query,
      interpretedFilters: parsed,
      parseRationale: parseRationale(parsed),
      results: scored.map((s) => ({
        product: s.product,
        matchedCriteria: s.matchedCriteria,
        score: s.score,
      })),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: "parse-failed", detail: message }, { status: 500 });
  }
}
