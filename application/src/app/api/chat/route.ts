import { chatStream, ollamaUp, type ChatMessage } from "@/lib/ai/client";
import { withSystemPrompt, type CopilotContext } from "@/lib/ai/copilot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ChatRequestBody {
  messages?: ChatMessage[];
  context?: CopilotContext;
}

const ENCODER = new TextEncoder();

export async function POST(req: Request) {
  let body: ChatRequestBody = {};
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "invalid-json" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const history = Array.isArray(body.messages) ? body.messages : [];
  if (history.length === 0) {
    return new Response(JSON.stringify({ error: "empty-messages" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!(await ollamaUp())) {
    return new Response(
      JSON.stringify({
        error: "ollama-down",
        detail:
          "Ollama isn't responding on OLLAMA_HOST. Start it with `ollama serve` and ensure llama3.1:8b is pulled.",
      }),
      { status: 503, headers: { "Content-Type": "application/json" } },
    );
  }

  // Build messages with stylist persona + current-page context prepended.
  const messages = await withSystemPrompt(history, body.context ?? {});

  // Plain text streaming — each chunk is a UTF-8 fragment of the response.
  // Client just reads body as a ReadableStream and appends to the assistant
  // message bubble. No SSE framing — simpler than Vercel ai protocol for
  // our needs and works with any fetch consumer.
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const chunk of chatStream(messages, { temperature: 0.6 })) {
          controller.enqueue(ENCODER.encode(chunk));
        }
        controller.close();
      } catch (err) {
        const msg = err instanceof Error ? err.message : "stream-error";
        controller.enqueue(ENCODER.encode(`\n\n[stylist offline — ${msg}]`));
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no", // disable proxy buffering for streaming
    },
  });
}
