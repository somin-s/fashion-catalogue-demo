// Recommender — two modes.
//
// Cold-start (M9a): user types an open-ended occasion query in chat
//   → 3 SKUs with one-line reasoning each. The chat panel surfaces these as
//   a [[recommend:...]] marker that ChatBubble renders as a horizontal rail.
//
// Warm-context (M9b): returning seeded customer on landing
//   → "Since last time" rail using history.viewed/saved/purchased.

import { chatJSON } from "./client";
import type { Customer, Product } from "@/lib/utils/types";

export interface RecommendationPick {
  slug: string;
  reason: string;
}

export interface RecommendData {
  mode: "cold-start" | "warm-context";
  headline: string;
  picks: RecommendationPick[];
}

interface RawRecs {
  picks?: { slug?: string; reason?: string }[];
}
function isRawRecs(x: unknown): x is RawRecs {
  return typeof x === "object" && x !== null;
}

// ── M9a · Cold-start ────────────────────────────────────────────────────────

const COLD_SYSTEM = `You are the Solène stylist picking 3 pieces from the catalog for an open-ended query. Voice: quiet, considered, never breathless. No exclamation marks.

Output ONLY strict JSON of the shape:
{ "picks": [{ "slug": "<exact-slug>", "reason": "one short sentence, ~14 words, naming the silhouette or fabric or occasion fit" }, ...] }

Rules:
- Pick exactly 3 SKUs from the catalog list provided
- Use the slug exactly as given
- Vary the picks: don't pick three pieces of the same category unless the user asked for it
- Reason should reference a concrete detail from the catalog row, not generic praise`;

export async function coldStartRecommend(
  query: string,
  catalog: Product[],
): Promise<RecommendData> {
  const catalogBlock = catalog
    .map(
      (p) =>
        `- slug=${p.slug} · "${p.title}" · ${p.category} · ${p.priceDisplay} · ${p.silhouette} · ${p.fabric.composition} · mood ${p.mood.join("/")} · occasion ${p.occasions.join("/")}`,
    )
    .join("\n");

  const userPrompt = `Query: "${query}"

Catalog (pick 3):
${catalogBlock}

Output the JSON now.`;

  const slugSet = new Set(catalog.map((p) => p.slug));

  try {
    const raw = await chatJSON<RawRecs>(
      [
        { role: "system", content: COLD_SYSTEM },
        { role: "user", content: userPrompt },
      ],
      { temperature: 0.4, numPredict: 400, validate: isRawRecs },
    );
    const picks: RecommendationPick[] = [];
    for (const p of raw.picks ?? []) {
      const slug = String(p.slug ?? "").trim();
      const reason = String(p.reason ?? "").trim();
      if (!slug || !slugSet.has(slug) || !reason) continue;
      picks.push({ slug, reason });
      if (picks.length === 3) break;
    }
    if (picks.length === 0) throw new Error("no-valid-picks");
    return {
      mode: "cold-start",
      headline: shortHeadline(query),
      picks,
    };
  } catch {
    // Fallback: pick 3 by random catalog walk
    const shuffled = [...catalog].sort(() => Math.random() - 0.5);
    return {
      mode: "cold-start",
      headline: shortHeadline(query),
      picks: shuffled.slice(0, 3).map((p) => ({
        slug: p.slug,
        reason: `${p.silhouette}, ${p.fabric.composition.toLowerCase()} — fits the brief.`,
      })),
    };
  }
}

function shortHeadline(query: string): string {
  const trimmed = query.trim();
  if (trimmed.length <= 56) return trimmed;
  return trimmed.slice(0, 53).trimEnd() + "…";
}

// ── M9b · Warm-context recall ───────────────────────────────────────────────

const WARM_SYSTEM = `You are the Solène stylist suggesting 3 fresh pieces for a returning customer. Voice: quiet, considered, never breathless. No exclamation marks.

Output ONLY strict JSON of the shape:
{ "picks": [{ "slug": "<exact-slug>", "reason": "one short sentence, ~14 words, framing the pick relative to their history (since-last-time)" }, ...] }

Rules:
- Pick 3 SKUs from the "candidate" list (these are pieces the customer hasn't bought or saved yet)
- The reason should connect to what they've already engaged with — silhouette echo, complementary category, etc.
- Don't recommend pieces from the "in-history" list — those are already in their world`;

export async function warmContextRecommend(
  customer: Customer,
  catalog: Product[],
): Promise<RecommendData> {
  const history = customer.history;
  const seenSlugs = new Set([
    ...(history?.viewed ?? []),
    ...(history?.saved ?? []),
    ...(history?.purchased ?? []),
  ]);
  const inHistory = catalog.filter((p) => seenSlugs.has(p.slug));
  const candidates = catalog.filter((p) => !seenSlugs.has(p.slug) && p.inStock);

  if (candidates.length === 0) {
    return {
      mode: "warm-context",
      headline: `Welcome back, ${customer.name.split(" ")[0]}`,
      picks: [],
    };
  }

  // Trim candidates to a manageable pool for the prompt
  const pool = candidates.slice(0, 24);

  const inHistoryBlock = inHistory
    .map((p) => `- slug=${p.slug} · "${p.title}" · ${p.category} · ${p.silhouette} · mood ${p.mood.join("/")}`)
    .join("\n");
  const candidateBlock = pool
    .map(
      (p) =>
        `- slug=${p.slug} · "${p.title}" · ${p.category} · ${p.priceDisplay} · ${p.silhouette} · mood ${p.mood.join("/")} · occasion ${p.occasions.join("/")}`,
    )
    .join("\n");

  const userPrompt = `Customer: ${customer.name}.
${history?.sizeReferenceBrand ? `Reference: ${history.sizeReferenceBrand} ${history.sizeReferenceSize ?? ""}.` : ""}

In their history (already viewed/saved/purchased — don't recommend these):
${inHistoryBlock || "(none — first visit)"}

Candidates (pick 3 fresh):
${candidateBlock}

Output the JSON now.`;

  const candidateSet = new Set(pool.map((p) => p.slug));

  try {
    const raw = await chatJSON<RawRecs>(
      [
        { role: "system", content: WARM_SYSTEM },
        { role: "user", content: userPrompt },
      ],
      { temperature: 0.35, numPredict: 400, validate: isRawRecs },
    );
    const picks: RecommendationPick[] = [];
    for (const p of raw.picks ?? []) {
      const slug = String(p.slug ?? "").trim();
      const reason = String(p.reason ?? "").trim();
      if (!slug || !candidateSet.has(slug) || !reason) continue;
      picks.push({ slug, reason });
      if (picks.length === 3) break;
    }
    if (picks.length === 0) throw new Error("no-valid-picks");
    return {
      mode: "warm-context",
      headline: `Since last time, ${customer.name.split(" ")[0]}`,
      picks,
    };
  } catch {
    // Fallback: pick 3 from pool with deterministic reasoning
    return {
      mode: "warm-context",
      headline: `Since last time, ${customer.name.split(" ")[0]}`,
      picks: pool.slice(0, 3).map((p) => ({
        slug: p.slug,
        reason: `${p.silhouette}, ${p.fabric.composition.toLowerCase()} — adjacent to what you've been looking at.`,
      })),
    };
  }
}
