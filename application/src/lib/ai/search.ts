// NL search — parses a fashion query into structured filters via Ollama JSON mode,
// then in-memory scores products by hard filters + softCriteria match.
//
// Skipping LLM-rerank for v1 — the in-memory scorer is fast enough on a laptop
// demo and the rationale chips don't need it. Revisit if ranking feels weak.

import { chatJSON } from "./client";
import type { Category, Product } from "@/lib/utils/types";

export interface ParsedQuery {
  category?: Category;
  priceMin?: number;
  priceMax?: number;
  sizes?: string[];
  fabric?: string;
  colour?: string;
  /** Short kebab-style phrases: occasion · season · silhouette · mood · constraint. */
  softCriteria: string[];
}

export interface ScoredProduct {
  product: Product;
  /** SoftCriteria phrases that hit this product's facets — used as PLP chips. */
  matchedCriteria: string[];
  /** Raw score (count of matched soft criteria). */
  score: number;
}

const CATEGORIES = [
  "dresses",
  "tops",
  "bottoms",
  "knitwear",
  "outerwear",
  "shoes",
  "accessories",
] as const;

const SYSTEM_PROMPT = `You are a fashion search parser for Solène, a Parisian editorial womenswear brand.
Parse the user's natural-language query into a strict JSON object with this shape:

{
  "category": one of ${CATEGORIES.map((c) => `"${c}"`).join(", ")}, or null,
  "priceMin": number or null,
  "priceMax": number or null,
  "sizes": array of strings (e.g. ["36","38"] or ["S","M"]) or null,
  "fabric": one short phrase (e.g. "linen", "silk", "merino wool") or null,
  "colour": one short phrase (e.g. "ivory", "rouge", "navy") or null,
  "softCriteria": array of 2–6 short kebab-case phrases capturing OCCASION, SEASON, SILHOUETTE, MOOD, and CONSTRAINTS the user implied.
}

softCriteria vocabulary — prefer these where they fit:
- occasion: garden-wedding, cocktail, work, weekend, beach, holiday, evening, day-to-night, first-date, dinner, travel
- season: summer, spring, autumn, winter, transitional, hot-weather, cold-weather
- silhouette: a-line, bias-cut, oversized, tailored, cropped, fitted, wide-leg, prairie, midi-length, maxi-length
- mood: romantic, minimal, editorial, classic, statement, effortless, polished, undone
- constraint: non-bridal, non-black, breathable, easy-care, packable, photographs-well, garden-friendly, modest, sleeveless

Rules:
- Output ONLY the JSON object. No commentary, no markdown fences.
- Use null for any field the query doesn't imply.
- Be conservative with hard filters (category/price/fabric/colour) — only set if the user clearly asks.
- Be generous with softCriteria — pull out everything the query implies, even subtly. A "garden wedding in July" implies softCriteria: ["garden-wedding","summer","romantic","non-bridal","garden-friendly"].
- Always lowercase kebab-case for softCriteria.

Examples:

Query: "garden wedding in Provence, July, not white"
Output: {"category":"dresses","priceMin":null,"priceMax":null,"sizes":null,"fabric":null,"colour":null,"softCriteria":["garden-wedding","summer","romantic","non-bridal","garden-friendly"]}

Query: "a knit I can throw over everything for transitional weeks under 300"
Output: {"category":"knitwear","priceMin":null,"priceMax":300,"sizes":null,"fabric":null,"colour":null,"softCriteria":["transitional","minimal","easy-care","effortless"]}

Query: "linen dress size 36 for weekend in the country"
Output: {"category":"dresses","priceMin":null,"priceMax":null,"sizes":["36"],"fabric":"linen","colour":null,"softCriteria":["weekend","summer","breathable","romantic"]}`;

interface RawParsed {
  category?: string | null;
  priceMin?: number | null;
  priceMax?: number | null;
  sizes?: string[] | null;
  fabric?: string | null;
  colour?: string | null;
  softCriteria?: string[] | null;
}

function isRawParsed(x: unknown): x is RawParsed {
  return typeof x === "object" && x !== null;
}

export async function parseQuery(query: string, signal?: AbortSignal): Promise<ParsedQuery> {
  const raw = await chatJSON<RawParsed>(
    [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: query },
    ],
    {
      temperature: 0.2,
      numPredict: 400,
      signal,
      validate: isRawParsed,
    },
  );

  const cat = typeof raw.category === "string" ? raw.category.toLowerCase() : undefined;
  return {
    category: (CATEGORIES as readonly string[]).includes(cat ?? "")
      ? (cat as Category)
      : undefined,
    priceMin: typeof raw.priceMin === "number" ? raw.priceMin : undefined,
    priceMax: typeof raw.priceMax === "number" ? raw.priceMax : undefined,
    sizes: Array.isArray(raw.sizes) && raw.sizes.length > 0
      ? raw.sizes.map((s) => String(s))
      : undefined,
    fabric: typeof raw.fabric === "string" ? raw.fabric.toLowerCase() : undefined,
    colour: typeof raw.colour === "string" ? raw.colour.toLowerCase() : undefined,
    softCriteria: Array.isArray(raw.softCriteria)
      ? raw.softCriteria.map((s) => String(s).toLowerCase().replace(/\s+/g, "-")).filter(Boolean)
      : [],
  };
}

/**
 * Score products against a parsed query. Hard filters cull first;
 * remaining products are sorted by softCriteria match count.
 */
export function scoreProducts(
  products: Product[],
  parsed: ParsedQuery,
  limit = 12,
): ScoredProduct[] {
  let candidates = products;

  // Hard filters
  if (parsed.category) {
    candidates = candidates.filter((p) => p.category === parsed.category);
  }
  if (typeof parsed.priceMax === "number") {
    candidates = candidates.filter((p) => p.priceEur <= parsed.priceMax!);
  }
  if (typeof parsed.priceMin === "number") {
    candidates = candidates.filter((p) => p.priceEur >= parsed.priceMin!);
  }
  if (parsed.sizes && parsed.sizes.length) {
    const wanted = new Set(parsed.sizes.map((s) => s.toUpperCase()));
    candidates = candidates.filter((p) =>
      p.sizes.some((s) => wanted.has(s.name.toUpperCase()) && s.inStock),
    );
  }
  if (parsed.fabric) {
    const f = parsed.fabric;
    candidates = candidates.filter((p) =>
      p.fabric.composition.toLowerCase().includes(f),
    );
  }
  if (parsed.colour) {
    const c = parsed.colour;
    candidates = candidates.filter((p) =>
      p.colours.some((col) => col.name.toLowerCase().includes(c)),
    );
  }

  // Soft scoring
  const scored: ScoredProduct[] = candidates.map((product) => {
    const facets = new Set<string>([
      ...product.occasions.map((x) => x.toLowerCase()),
      ...product.seasons.map((x) => x.toLowerCase()),
      product.silhouette.toLowerCase(),
      ...product.mood.map((x) => x.toLowerCase()),
      ...product.softTags.map((x) => x.toLowerCase()),
    ]);
    const matched: string[] = [];
    for (const criterion of parsed.softCriteria) {
      // Match if the criterion (or its root word) appears in any facet,
      // or if a facet contains the criterion as a substring.
      const root = criterion.replace(/-/g, " ");
      if (
        facets.has(criterion) ||
        Array.from(facets).some(
          (f) => f.includes(criterion) || criterion.includes(f) || f.includes(root),
        )
      ) {
        matched.push(criterion);
      }
    }
    return { product, matchedCriteria: matched, score: matched.length };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.product.priceEur - b.product.priceEur;
  });

  return scored.slice(0, limit);
}

/** Compose a one-sentence rationale for the parse banner. Deterministic, no LLM. */
export function parseRationale(parsed: ParsedQuery): string {
  const bits: string[] = [];
  if (parsed.category) bits.push(parsed.category);
  if (parsed.colour) bits.push(parsed.colour);
  if (parsed.fabric) bits.push(parsed.fabric);
  if (parsed.priceMax) bits.push(`under €${parsed.priceMax}`);
  if (parsed.sizes && parsed.sizes.length) bits.push(`size ${parsed.sizes.join("/")}`);
  for (const s of parsed.softCriteria.slice(0, 4)) bits.push(s.replace(/-/g, " "));
  if (bits.length === 0) return "Reading this broadly — show me what fits.";
  return `Reading this as: ${bits.join(" · ")}.`;
}
