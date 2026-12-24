// Outfit composer — anchor mode for now.
//
// Anchor mode: given a product (the "anchor"), pick 3 complementary pieces
// from other categories that go with it. Slot picks are deterministic (top-1
// per slot by softTag overlap); the LLM writes the per-slot reasoning.
//
// Brief mode (M8b) is also exposed but is essentially the M5b path — for v1
// it's wired only through the PDF-drop fixture flow. NL brief in chat is
// polish for later.

import { chatJSON } from "./client";
import type { Category, Product } from "@/lib/utils/types";

export type OutfitSlot =
  | "dress"
  | "top"
  | "bottom"
  | "shoes"
  | "bag"
  | "jewellery"
  | "outerwear"
  | "knitwear";

export interface OutfitSlotPick {
  slug: string;
  slot: OutfitSlot;
  reason: string;
}

export interface OutfitAnchorData {
  anchorSlug: string;
  pieces: OutfitSlotPick[];
  tradeoff: string;
}

// Per anchor category, what slots fill the rest of the outfit?
const COMPLEMENTS: Record<Category, OutfitSlot[]> = {
  dresses:     ["shoes", "bag", "jewellery"],
  tops:        ["bottom", "shoes", "bag"],
  bottoms:     ["top", "shoes", "outerwear"],
  knitwear:    ["bottom", "shoes", "bag"],
  outerwear:   ["top", "bottom", "shoes"],
  shoes:       ["dress", "bag", "outerwear"],
  accessories: ["dress", "shoes", "outerwear"],
};

// Map an outfit slot back to which catalog category fills it.
const SLOT_TO_CATEGORY: Record<OutfitSlot, Category> = {
  dress:     "dresses",
  top:       "tops",
  bottom:    "bottoms",
  knitwear:  "knitwear",
  outerwear: "outerwear",
  shoes:     "shoes",
  bag:       "accessories",
  jewellery: "accessories",
};

// Distinguish bags from jewellery via subcategory / softTag heuristics.
function categoryMatchesSlot(p: Product, slot: OutfitSlot): boolean {
  const cat = SLOT_TO_CATEGORY[slot];
  if (p.category !== cat) return false;
  if (cat !== "accessories") return true;
  const sub = (p.subcategory ?? "").toLowerCase();
  const title = p.title.toLowerCase();
  const isBag =
    sub.includes("bag") ||
    sub.includes("tote") ||
    sub.includes("clutch") ||
    title.includes("tote") ||
    title.includes("bag");
  const isJewellery =
    sub.includes("earring") ||
    sub.includes("ring") ||
    sub.includes("necklace") ||
    title.includes("earring") ||
    title.includes("ring") ||
    title.includes("necklace");
  if (slot === "bag") return isBag;
  if (slot === "jewellery") return isJewellery;
  return true;
}

function overlap(a: Product, b: Product): number {
  const aTags = new Set([
    ...a.occasions,
    ...a.seasons,
    a.silhouette,
    ...a.mood,
    ...a.softTags,
  ]);
  const bTags = [
    ...b.occasions,
    ...b.seasons,
    b.silhouette,
    ...b.mood,
    ...b.softTags,
  ];
  return bTags.reduce((n, t) => (aTags.has(t) ? n + 1 : n), 0);
}

/** Top-1 candidate per slot, prefering in-stock, ranked by softTag overlap. */
function pickAnchorPieces(
  anchor: Product,
  catalog: Product[],
  excludeSlugs: Set<string>,
): { slot: OutfitSlot; product: Product }[] {
  const slots = COMPLEMENTS[anchor.category] ?? ["shoes", "bag", "jewellery"];
  const result: { slot: OutfitSlot; product: Product }[] = [];
  for (const slot of slots) {
    const candidates = catalog
      .filter(
        (p) =>
          p.id !== anchor.id &&
          !excludeSlugs.has(p.slug) &&
          categoryMatchesSlot(p, slot) &&
          p.inStock,
      )
      .map((p) => ({ product: p, score: overlap(anchor, p) }))
      .sort((a, b) => b.score - a.score);
    if (candidates[0]) {
      result.push({ slot, product: candidates[0].product });
      excludeSlugs.add(candidates[0].product.slug);
    }
  }
  return result;
}

const OUTFIT_SYSTEM = `You are the Solène stylist composing an outfit around a chosen anchor piece. Voice: quiet, considered, never breathless. No exclamation marks. No "I'd be happy to" / "great question" / "as an AI".

Output ONLY strict JSON of the shape:
{
  "pieces": [{ "slug": "<as given>", "slot": "<as given>", "reason": "one short sentence, ~14 words, explaining why this piece earns this slot for this anchor" }, ...],
  "tradeoff": "one short sentence acknowledging a swap you considered but rejected, ~18 words"
}

The reason for each piece should reference the anchor's silhouette, fabric, mood, or occasion explicitly. Trade-off should name a specific piece you considered (by title or a slot keyword) and why the chosen pick wins. Keep slug + slot exactly as given.`;

interface RawOutfit {
  pieces?: { slug?: string; slot?: string; reason?: string }[];
  tradeoff?: string;
}
function isRawOutfit(x: unknown): x is RawOutfit {
  return typeof x === "object" && x !== null;
}

export async function outfitFromAnchor(
  anchor: Product,
  catalog: Product[],
  cartSlugs: string[] = [],
): Promise<OutfitAnchorData> {
  const exclude = new Set<string>([anchor.slug, ...cartSlugs]);
  const picks = pickAnchorPieces(anchor, catalog, exclude);

  if (picks.length === 0) {
    return {
      anchorSlug: anchor.slug,
      pieces: [],
      tradeoff: "Nothing in the season pairs neatly — try a different anchor.",
    };
  }

  const userPrompt = `Anchor: "${anchor.title}" (${anchor.category}, ${anchor.priceDisplay}, ${anchor.silhouette}, ${anchor.fabric.composition}, mood: ${anchor.mood.join("/")}, occasion: ${anchor.occasions.join("/")})

Pieces chosen for each slot (don't change them — only write the reasons):
${picks
  .map(
    (p, i) =>
      `${i + 1}. slot=${p.slot} · slug=${p.product.slug} · "${p.product.title}" · ${p.product.priceDisplay} · ${p.product.fabric.composition} · ${p.product.silhouette} · mood ${p.product.mood.join("/")}`,
  )
  .join("\n")}

Write the JSON now.`;

  const fallback: OutfitAnchorData = {
    anchorSlug: anchor.slug,
    pieces: picks.map((p) => ({
      slug: p.product.slug,
      slot: p.slot,
      reason: `${p.product.silhouette}, ${p.product.fabric.composition.toLowerCase()} — pairs with the anchor's mood.`,
    })),
    tradeoff: "Picked the strongest soft-tag overlap; the second-best choice was a hair too matchy.",
  };

  try {
    const raw = await chatJSON<RawOutfit>(
      [
        { role: "system", content: OUTFIT_SYSTEM },
        { role: "user", content: userPrompt },
      ],
      { temperature: 0.45, numPredict: 400, validate: isRawOutfit },
    );

    const slotMap = new Map(picks.map((p) => [`${p.slot}:${p.product.slug}`, p]));
    const pieces: OutfitSlotPick[] = [];
    for (const r of raw.pieces ?? []) {
      const slug = String(r.slug ?? "").trim();
      const slot = String(r.slot ?? "").trim() as OutfitSlot;
      const key = `${slot}:${slug}`;
      const reason = String(r.reason ?? "").trim();
      if (slotMap.has(key) && reason) {
        pieces.push({ slug, slot, reason });
      }
    }
    // Fill any missing slots from fallback
    for (const p of picks) {
      const have = pieces.find((x) => x.slug === p.product.slug);
      if (!have) {
        pieces.push(fallback.pieces.find((f) => f.slug === p.product.slug)!);
      }
    }
    const tradeoff = String(raw.tradeoff ?? fallback.tradeoff).trim();
    return { anchorSlug: anchor.slug, pieces, tradeoff };
  } catch {
    return fallback;
  }
}
