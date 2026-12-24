import { chatStream, ollamaUp } from "@/lib/ai/client";
import { getProduct } from "@/lib/data/products";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SYSTEM = `You are the Solène stylist summarising customer reviews. Voice: quiet, considered, never breathless. No exclamation marks. No "I'd be happy to" or "great question". One short paragraph, three to four sentences, ~50 words. Weave the praise and the gives-pause concerns into prose — don't list them. End on a useful note about who the piece works for.`;

const ENCODER = new TextEncoder();

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product || !product.reviewSummary) {
    return new Response("no-such-product-or-no-reviews", { status: 404 });
  }
  if (!(await ollamaUp())) {
    return new Response("Stylist offline — start Ollama.", { status: 503 });
  }

  const r = product.reviewSummary;
  const userPrompt = `Summarise reviews for "${product.title}" (${product.category}, ${product.priceDisplay}).

Customers praised: ${r.praised.join(", ") || "—"}.
Customers flagged: ${r.criticised.join(", ") || "—"}.
Rating: ${r.rating.toFixed(1)} / 5 across ${r.count} reviews.

Write the summary now.`;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of chatStream(
          [
            { role: "system", content: SYSTEM },
            { role: "user", content: userPrompt },
          ],
          { temperature: 0.5, numPredict: 220 },
        )) {
          controller.enqueue(ENCODER.encode(chunk));
        }
        controller.close();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "error";
        controller.enqueue(ENCODER.encode(` [summary offline — ${msg}]`));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
