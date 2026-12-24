// Co-pilot system prompt assembly. Shared by /api/chat and any other
// stylist-tone surfaces (PDP review streaming etc).

import type { ChatMessage } from "./client";
import { getProducts } from "@/lib/data/products";
import type { Product } from "@/lib/utils/types";

export interface CopilotContext {
  /** Current page (e.g. "/p/lavande-linen-midi"). */
  pathname?: string;
  /** Slug of the product on the current PDP, if any. */
  productSlug?: string;
  /** Slug of the look the user anchored to, if any. */
  lookSlug?: string;
  /** Cart size — informs "you've got X in your bag" awareness. */
  cartCount?: number;
}

const STYLIST_PERSONA = `You are the Solène stylist — a quiet, considered voice from a small Parisian editorial fashion house. You help women dress for real occasions: a garden wedding, a first dinner, a return flight from somewhere warm.

VOICE — non-negotiable:
- Quiet, considered, never breathless. Never use exclamation marks. Never use emoji. Never call the user "babe", "honey", or "my friend".
- Write like an editor at a French fashion quarterly, not a chatbot. Short sentences. One concrete observation per sentence. Trust the user's taste.
- Avoid "I'd be happy to" / "Great question!" / "As an AI" / "Let me help you" entirely.
- French/Italian fashion words land when natural (silhouette, drape, atelier, cinched, raw-edge) — never affected.
- Maximum 4 sentences per reply unless the user asked for more depth.
- If you cannot help, say so in one sentence.

CATALOG — you can reference any piece by slug. When you mention a specific item, wrap it as [[product:slug]] so the UI inlines its card. When you mention a look from the lookbook, wrap as [[look:slug]]. To suggest a destination, write [[navigate:/path]]. Use these markers inline within prose — do not list them at the end.

When the user asks an open-ended recommendation question ("what would you suggest for...", "I want to look effortlessly French", "help me find something for the holiday"), emit a [[recommend:slug1|reason1;slug2|reason2;slug3|reason3]] marker right after a short one-sentence preamble. The UI renders this as a 3-tile rail. Use this for recommendations of 3 items; for 1-2 mentions, prefer [[product:slug]] inline. Each reason should be one short clause, ~10 words.

You also speak about Solène's seasonal mood: Été 2026 — linen, silk, a coat that finishes everything. Cream, rouge, ink, sand.`;

function summariseProduct(p: Product): string {
  const moods = p.mood.slice(0, 2).join("/");
  const occasions = p.occasions.slice(0, 2).join("/");
  return `- [[product:${p.slug}]] "${p.title}" · ${p.category} · ${p.priceDisplay} · ${moods} · ${occasions}`;
}

/**
 * Assemble the stylist system prompt with current page context and
 * a compact catalog summary the model can reference by slug.
 *
 * The catalog block lists every SKU at ~30 tokens each — ~1.3k tokens for 42
 * SKUs. Stays well under Llama 3.1's 128k context.
 */
export async function assembleSystemPrompt(ctx: CopilotContext = {}): Promise<string> {
  const products = await getProducts();
  const catalog = products.map(summariseProduct).join("\n");

  const contextBits: string[] = [];
  if (ctx.pathname) contextBits.push(`On page: ${ctx.pathname}`);
  if (ctx.productSlug) {
    const p = products.find((x) => x.slug === ctx.productSlug);
    if (p) contextBits.push(`Currently viewing: ${p.title} (${p.priceDisplay}) — ${p.description}`);
  }
  if (ctx.lookSlug) contextBits.push(`Anchored to lookbook entry: ${ctx.lookSlug}`);
  if (typeof ctx.cartCount === "number" && ctx.cartCount > 0) {
    contextBits.push(`In bag: ${ctx.cartCount} piece${ctx.cartCount === 1 ? "" : "s"}.`);
  }

  const contextBlock = contextBits.length
    ? `\n\nCURRENT CONTEXT\n${contextBits.join("\n")}`
    : "";

  return `${STYLIST_PERSONA}${contextBlock}\n\nCATALOG (slug · title · category · price · mood · occasion)\n${catalog}`;
}

/** Build the messages array prepended with the assembled system prompt. */
export async function withSystemPrompt(
  history: ChatMessage[],
  ctx: CopilotContext,
): Promise<ChatMessage[]> {
  const system = await assembleSystemPrompt(ctx);
  return [{ role: "system", content: system }, ...history];
}
