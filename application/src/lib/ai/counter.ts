// Three counter generators — fired at the moments users hesitate.
//
// Picks are deterministic (fast, predictable for the demo); the *reasoning*
// is what the LLM contributes — stylist-toned prose grounded in the product
// facts we pass in.

import { chatJSON } from "./client";
import type { Product } from "@/lib/utils/types";

// ── M7a · Size fit ──────────────────────────────────────────────────────────

export interface SizeFitData {
  verdict: "true-to-size" | "size-up" | "size-down" | "varies";
  reasoning: string;
  suggestedSize?: string;
}

const SIZE_SYSTEM = `You are the Solène stylist giving honest size guidance. Voice: quiet, considered, never breathless. No exclamation marks. No "I'd be happy to" / "great question" / "as an AI".

Output ONLY strict JSON of the shape:
{
  "verdict": "true-to-size" | "size-up" | "size-down" | "varies",
  "reasoning": "one short sentence, ~14 words, naming the fabric or cut detail that drives the verdict",
  "suggestedSize": "alternative size as a string, or null"
}

Rules:
- verdict reflects the piece's general fit (not just the asked size)
- Reasoning grounded in the facts given: fabric composition, stretch, fit class, silhouette
- If verdict is size-up or size-down, include suggestedSize (one larger / one smaller than the asked size)
- If verdict is true-to-size or varies, suggestedSize is null`;

function isSizeFit(x: unknown): x is SizeFitData {
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  return typeof o.verdict === "string" && typeof o.reasoning === "string";
}

export async function sizeFit(
  product: Product,
  askedSize: string,
  referenceBrand?: string,
  referenceSize?: string,
): Promise<SizeFitData> {
  const ref =
    referenceBrand && referenceSize
      ? `Customer reference: normally a ${referenceBrand} ${referenceSize}.`
      : "Customer hasn't given a reference brand.";

  const userPrompt = `Will the "${product.title}" fit in our size ${askedSize}?

Facts:
- Fabric: ${product.fabric.composition}
- Fit class: ${product.fabric.fit}
- Stretch: ${product.fabric.stretch ? "yes" : "no"}
- Silhouette: ${product.silhouette}
- Available sizes: ${product.sizes.map((s) => `${s.name}${s.inStock ? "" : " (oos)"}`).join(", ")}

${ref}

Output the JSON now.`;

  return chatJSON<SizeFitData>(
    [
      { role: "system", content: SIZE_SYSTEM },
      { role: "user", content: userPrompt },
    ],
    {
      temperature: 0.25,
      numPredict: 220,
      validate: isSizeFit,
    },
  );
}

// ── M7b · Alternative counter ───────────────────────────────────────────────

export type AltReason = "oos" | "over-budget" | "wrong-vibe";

export interface AltMatch {
  slug: string;
  reason: string;
}

export interface AltCounterData {
  reason: AltReason;
  matches: AltMatch[];
}

/**
 * Pick 3 alternatives by tag overlap with the original. Optionally constrains
 * by reason (in-stock for OOS, cheaper for over-budget, different-mood for vibe).
 */
function pickAlternatives(
  original: Product,
  catalog: Product[],
  reason: AltReason,
  askedSize?: string,
): Product[] {
  const originalTags = new Set([
    ...original.occasions,
    ...original.seasons,
    original.silhouette,
    ...original.mood,
    ...original.softTags,
  ]);

  let candidates = catalog.filter((p) => p.id !== original.id && p.category === original.category);

  if (reason === "oos" && askedSize) {
    // Must be in stock in the asked size
    candidates = candidates.filter((p) =>
      p.sizes.some((s) => s.name.toUpperCase() === askedSize.toUpperCase() && s.inStock),
    );
  } else if (reason === "over-budget") {
    // Must be cheaper than original
    candidates = candidates.filter((p) => p.priceEur < original.priceEur);
  }
  // wrong-vibe: keep all candidates, scoring will prefer overlap-yet-distinct

  const scored = candidates.map((p) => {
    const pTags = new Set([
      ...p.occasions,
      ...p.seasons,
      p.silhouette,
      ...p.mood,
      ...p.softTags,
    ]);
    let overlap = 0;
    for (const t of pTags) if (originalTags.has(t)) overlap++;
    return { product: p, overlap };
  });

  scored.sort((a, b) => {
    if (b.overlap !== a.overlap) return b.overlap - a.overlap;
    return a.product.priceEur - b.product.priceEur;
  });
  return scored.slice(0, 3).map((x) => x.product);
}

const ALT_SYSTEM = `You are the Solène stylist suggesting alternatives. Voice: quiet, considered, never breathless. No exclamation marks.

Output ONLY strict JSON of the shape:
{ "matches": [{ "slug": "<original-slug>", "reason": "one short sentence, ~14 words, explaining why this is the right swap" }, ...] }

The reasoning should reference what's similar AND what's different vs the original — e.g. "Same a-line silhouette in linen rather than silk, breathes better in heat" or "Lower price, similar mood, slightly more structured".`;

interface RawAlt {
  matches?: { slug?: string; reason?: string }[];
}
function isRawAlt(x: unknown): x is RawAlt {
  return typeof x === "object" && x !== null;
}

export async function altCounter(
  original: Product,
  catalog: Product[],
  reason: AltReason,
  askedSize?: string,
): Promise<AltCounterData> {
  const picks = pickAlternatives(original, catalog, reason, askedSize);
  if (picks.length === 0) {
    return { reason, matches: [] };
  }

  const reasonLabel: Record<AltReason, string> = {
    "oos":         `the customer wants size ${askedSize ?? "—"} but it's sold out`,
    "over-budget": `the original is over budget at ${original.priceDisplay}`,
    "wrong-vibe":  "the original is the right idea but the wrong vibe",
  };

  const userPrompt = `Original: "${original.title}" (${original.category}, ${original.priceDisplay}, ${original.silhouette}, ${original.fabric.composition}, mood: ${original.mood.join("/")})

Reason for swap: ${reasonLabel[reason]}.

Candidates (in priority order):
${picks
  .map(
    (p, i) =>
      `${i + 1}. slug=${p.slug} · "${p.title}" · ${p.priceDisplay} · ${p.silhouette} · ${p.fabric.composition} · mood ${p.mood.join("/")}`,
  )
  .join("\n")}

Write a reason for each of the 3 candidates in the order given. Keep the slug exactly as listed.`;

  try {
    const raw = await chatJSON<RawAlt>(
      [
        { role: "system", content: ALT_SYSTEM },
        { role: "user", content: userPrompt },
      ],
      { temperature: 0.4, numPredict: 320, validate: isRawAlt },
    );
    const slugMap = new Map(picks.map((p) => [p.slug, p]));
    const matches: AltMatch[] = [];
    for (const m of raw.matches ?? []) {
      const slug = String(m.slug ?? "").trim();
      if (!slug || !slugMap.has(slug)) continue;
      matches.push({ slug, reason: String(m.reason ?? "").trim() });
    }
    // Fill any missing entries with a deterministic fallback in pick-order
    for (const p of picks) {
      if (matches.find((m) => m.slug === p.slug)) continue;
      matches.push({
        slug: p.slug,
        reason:
          reason === "over-budget"
            ? `${original.priceEur - p.priceEur} euros less, similar mood.`
            : reason === "oos"
              ? `In stock in your size, same category.`
              : `Same category, different mood — a useful counterpoint.`,
      });
    }
    return { reason, matches: matches.slice(0, 3) };
  } catch {
    // Hard fallback: deterministic reasons only
    return {
      reason,
      matches: picks.map((p) => ({
        slug: p.slug,
        reason: `${p.silhouette}, ${p.fabric.composition.toLowerCase()}, ${p.priceDisplay}.`,
      })),
    };
  }
}

// ── M7c · Objection counter (cart) ──────────────────────────────────────────

export type ObjectionType = "free-ship" | "bundle" | "try-on";

export interface ObjectionData {
  type: ObjectionType;
  headline: string;
  detail: string;
  /** Slug of a suggested piece to add (free-ship + bundle paths). */
  suggestedSlug?: string;
  /** Distance to the free-ship threshold, in EUR. */
  deltaEur?: number;
}

const FREE_SHIP_THRESHOLD = 200;

interface CartLine {
  sku: string;
  qty: number;
  unitPrice: number;
}

export function objectionCounter(items: CartLine[], catalog: Product[]): ObjectionData {
  const subtotal = items.reduce((s, l) => s + l.unitPrice * l.qty, 0);
  const inCartSlugs = new Set(items.map((l) => l.sku));

  // Path 1 — free-ship nudge
  if (subtotal > 0 && subtotal < FREE_SHIP_THRESHOLD) {
    const delta = FREE_SHIP_THRESHOLD - subtotal;
    const candidate = [...catalog]
      .filter((p) => !inCartSlugs.has(p.slug) && p.priceEur <= delta + 60 && p.priceEur >= delta - 20)
      .sort((a, b) => Math.abs(a.priceEur - delta) - Math.abs(b.priceEur - delta))[0];
    if (candidate) {
      return {
        type: "free-ship",
        headline: `You're €${delta.toFixed(0)} from free shipping.`,
        detail: `${candidate.title} (${candidate.priceDisplay}) would do it — and it pairs with the season.`,
        suggestedSlug: candidate.slug,
        deltaEur: delta,
      };
    }
    return {
      type: "free-ship",
      headline: `You're €${delta.toFixed(0)} from free shipping.`,
      detail: "Add a smaller piece — a scarf or a pair of earrings closes the gap.",
      deltaEur: delta,
    };
  }

  // Path 2 — bundle savings hint when 2+ items
  if (items.length >= 2 && subtotal >= FREE_SHIP_THRESHOLD) {
    const candidate = [...catalog]
      .filter((p) => !inCartSlugs.has(p.slug) && p.category === "accessories" && p.priceEur < 150)
      .sort((a, b) => a.priceEur - b.priceEur)[0];
    if (candidate) {
      return {
        type: "bundle",
        headline: "Round it out?",
        detail: `${candidate.title} (${candidate.priceDisplay}) finishes the look — same season, won't fight what's in the bag.`,
        suggestedSlug: candidate.slug,
      };
    }
  }

  // Path 3 — try-on reassurance
  return {
    type: "try-on",
    headline: "30-day try-on.",
    detail:
      "Try anything at home — return what doesn't fit within 30 days, prepaid label included. Drop the receipt on the stylist panel to start.",
  };
}
