// Ollama HTTP client — minimal, dependency-free, streaming + JSON-mode.
// Reads OLLAMA_HOST + OLLAMA_MODEL from env. Used by every M4+ AI feature.
//
// Docs: https://github.com/ollama/ollama/blob/main/docs/api.md

const HOST = process.env.OLLAMA_HOST ?? "http://localhost:11434";
const MODEL = process.env.OLLAMA_MODEL ?? "llama3.1:8b";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatOptions {
  /** Override the env-configured model. */
  model?: string;
  /** Lower = more deterministic. 0.0–1.0 useful range. */
  temperature?: number;
  /** Cap response tokens. Ollama default is unlimited. */
  numPredict?: number;
  /** AbortSignal for early termination. */
  signal?: AbortSignal;
}

interface OllamaChatChunk {
  model: string;
  created_at: string;
  message: { role: string; content: string };
  done: boolean;
  // present on the final chunk
  total_duration?: number;
  eval_count?: number;
}

/**
 * Non-streaming chat — assembles the full response string.
 * Use for short completions, JSON parsing, anything where streaming
 * doesn't matter for UX.
 */
export async function chat(
  messages: ChatMessage[],
  opts: ChatOptions = {},
): Promise<string> {
  const res = await fetch(`${HOST}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: opts.signal,
    body: JSON.stringify({
      model: opts.model ?? MODEL,
      messages,
      stream: false,
      options: {
        temperature: opts.temperature ?? 0.4,
        num_predict: opts.numPredict ?? -1,
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`Ollama chat → HTTP ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as OllamaChatChunk;
  return data.message?.content ?? "";
}

/**
 * Streaming chat — yields response text fragments as they arrive.
 * Use for the co-pilot chat panel + any user-facing typing-in feel.
 */
export async function* chatStream(
  messages: ChatMessage[],
  opts: ChatOptions = {},
): AsyncGenerator<string, void, void> {
  const res = await fetch(`${HOST}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: opts.signal,
    body: JSON.stringify({
      model: opts.model ?? MODEL,
      messages,
      stream: true,
      options: {
        temperature: opts.temperature ?? 0.6,
        num_predict: opts.numPredict ?? -1,
      },
    }),
  });
  if (!res.ok || !res.body) {
    throw new Error(`Ollama chatStream → HTTP ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    // Ollama streams newline-delimited JSON
    let nl: number;
    while ((nl = buffer.indexOf("\n")) !== -1) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line) continue;
      try {
        const chunk = JSON.parse(line) as OllamaChatChunk;
        if (chunk.message?.content) yield chunk.message.content;
        if (chunk.done) return;
      } catch {
        // Ignore malformed lines — defensive against partial chunks
      }
    }
  }
}

/**
 * JSON-mode chat — Ollama returns a strict JSON object matching the
 * caller's expected shape. We still validate before returning.
 *
 * Llama 3.1's JSON mode is fairly reliable but not perfect — callers
 * should be ready for parse failures and validate the resulting shape.
 */
export async function chatJSON<T>(
  messages: ChatMessage[],
  opts: ChatOptions & { validate?: (raw: unknown) => raw is T } = {},
): Promise<T> {
  const res = await fetch(`${HOST}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: opts.signal,
    body: JSON.stringify({
      model: opts.model ?? MODEL,
      messages,
      stream: false,
      format: "json",
      options: {
        temperature: opts.temperature ?? 0.2,
        num_predict: opts.numPredict ?? 512,
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`Ollama chatJSON → HTTP ${res.status}: ${await res.text()}`);
  }
  const data = (await res.json()) as OllamaChatChunk;
  const raw = JSON.parse(data.message.content) as unknown;
  if (opts.validate && !opts.validate(raw)) {
    throw new Error(`Ollama chatJSON validation failed: ${JSON.stringify(raw).slice(0, 200)}`);
  }
  return raw as T;
}

/** Quick health check — true if Ollama responds within the timeout. */
export async function ollamaUp(timeoutMs = 1500): Promise<boolean> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetch(`${HOST}/api/tags`, { signal: ctl.signal });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

export const config = { host: HOST, model: MODEL };
