// Seeded structured shapes for the 4 M5 demo fixtures.
//
// Real vision / PDF-text extraction is plumbed in /api/pdf/parse but skipped
// for v1 — the drop zone matches the filename and returns the canned shape.
// This is the "demo path": deterministic, offline, zero API cost.
//
// To extend M5 beyond the 4 fixtures, wire a Claude vision call in
// /api/pdf/parse for the image branch + Llama JSON-mode for the text branch,
// then fall through to matchFixture() only as fallback.

export type DropIntent =
  | "style-board"
  | "outfit-brief"
  | "size-chart"
  | "receipt"
  | "unknown";

export interface StyleMatch {
  slug: string;
  confidence: number; // 0..1
  reason: string;
}

export interface StyleBoardData {
  palette: string[];
  silhouette: string;
  mood: string;
  era: string;
  occasionCues: string[];
  matches: StyleMatch[];
}

export interface OutfitPiece {
  slug: string;
  slot: "dress" | "top" | "bottom" | "shoes" | "bag" | "jewellery" | "outerwear";
  reason: string;
}

export interface OutfitBriefData {
  occasion: string;
  weather: string;
  dressCode: string;
  constraints: string[];
  outfit: {
    pieces: OutfitPiece[];
    tradeoff: string;
  };
}

export interface SizeChartData {
  brand: string;
  userSize: string;
  soleneRecommendation: string;
  fitNotes: string[];
  confidence: number;
  /** Slugs of pieces the fitNotes reference — surfaced as thumbnails in SizeCard. */
  referenceProducts: string[];
}

export interface ReceiptItem {
  sku: string;
  size: string;
  qty: number;
  unitPrice: number;
}

export interface ReceiptData {
  orderId: string;
  customerName: string;
  customerEmail: string;
  date: string;
  status: string;
  /** Items in the order — rendered as thumbnails in RmaCard. */
  items: ReceiptItem[];
}

export type DropData =
  | { intent: "style-board"; data: StyleBoardData }
  | { intent: "outfit-brief"; data: OutfitBriefData }
  | { intent: "size-chart"; data: SizeChartData }
  | { intent: "receipt"; data: ReceiptData }
  | { intent: "unknown"; data: { filename: string; message: string } };

/** Match by filename pattern. Case-insensitive keyword search. */
export function matchFixture(filename: string): DropData {
  const f = filename.toLowerCase();

  if (f.includes("style-board") || f.includes("moodboard") || f.includes("tear")) {
    return { intent: "style-board", data: STYLE_BOARD_ROUJE };
  }
  if (f.includes("outfit") || f.includes("brief")) {
    return { intent: "outfit-brief", data: OUTFIT_PROVENCE };
  }
  if (f.includes("size") || f.includes("chart")) {
    return { intent: "size-chart", data: SIZE_CHART_ZARA };
  }
  if (f.includes("receipt") || f.includes("invoice") || f.includes("order") || /sol-\d{4}-\d{4}/i.test(f)) {
    return { intent: "receipt", data: RECEIPT_SOL_2026_0418 };
  }

  return {
    intent: "unknown",
    data: {
      filename,
      message:
        "Demo path — only the 4 sample fixtures are wired. Drop outfit-brief / size-chart / receipt / style-board files (or use the sample buttons).",
    },
  };
}

// ── Canned shapes ───────────────────────────────────────────────────────────

const STYLE_BOARD_ROUJE: StyleBoardData = {
  palette: ["ivory", "rouge", "ink"],
  silhouette: "bias-cut",
  mood: "romantic, undone",
  era: "1970s French",
  occasionCues: ["evening", "dinner", "summer"],
  matches: [
    {
      slug: "rouge-bias-slip",
      confidence: 0.87,
      reason: "Closest silhouette and same rouge note — the obvious answer.",
    },
    {
      slug: "lavande-linen-midi",
      confidence: 0.74,
      reason: "Same romantic mood, slightly more structured — better for daytime.",
    },
    {
      slug: "amelie-prairie",
      confidence: 0.68,
      reason: "Same palette and era, different cut — more covered.",
    },
  ],
};

const OUTFIT_PROVENCE: OutfitBriefData = {
  occasion: "garden wedding · Provence",
  weather: "hot · 32°C",
  dressCode: "non-bridal · daytime",
  constraints: ["grass-friendly", "photographs-well", "linen or silk only"],
  outfit: {
    pieces: [
      {
        slug: "lavande-linen-midi",
        slot: "dress",
        reason: "Linen breathes at 32°C. Lavande reads non-bridal. Midi length skims grass.",
      },
      {
        slug: "paris-ballet-flat",
        slot: "shoes",
        reason: "Flat, leather, photogenic — heels sink in lavender beds.",
      },
      {
        slug: "structured-tote",
        slot: "bag",
        reason: "Clean line, holds a wrap for the reception, no fuss.",
      },
      {
        slug: "ovale-hoop-earrings",
        slot: "jewellery",
        reason: "Quiet shine, won't catch on the linen.",
      },
    ],
    tradeoff:
      "I picked the Lavande over the Rouge Bias Slip — silk creases on long days outdoors. If you want silk anyway, ask me about the Atelier evening look.",
  },
};

const SIZE_CHART_ZARA: SizeChartData = {
  brand: "Zara",
  userSize: "S",
  soleneRecommendation: "36",
  fitNotes: [
    "Our linen pieces run true-to-size — your Solène 36 holds for the Lavande Midi.",
    "The Lyon Trench (wool) runs slightly slim — size up to 38 if between.",
    "Bias-cut slips are forgiving — 36 works.",
  ],
  confidence: 0.92,
  referenceProducts: ["lavande-linen-midi", "lyon-trench", "rouge-bias-slip"],
};

const RECEIPT_SOL_2026_0418: ReceiptData = {
  orderId: "SOL-2000-0001",
  customerName: "Sample Shopper 1",
  customerEmail: "demo@example.invalid",
  date: "2026-04-12",
  status: "delivered",
  items: [
    { sku: "marin-knit-tee",    size: "S",  qty: 1, unitPrice: 95 },
    { sku: "paris-ballet-flat", size: "37", qty: 1, unitPrice: 245 },
  ],
};

// Sample-button metadata used by the panel to render quick-load chips.
export const SAMPLE_FIXTURES: Array<{
  filename: string;
  label: string;
  intent: DropIntent;
}> = [
  { filename: "outfit-brief-provence.pdf", label: "Outfit brief · Provence", intent: "outfit-brief" },
  { filename: "style-board-rouje.jpg",     label: "Style board · Rouje tear",  intent: "style-board" },
  { filename: "size-chart-zara.pdf",       label: "Size chart · Zara",         intent: "size-chart" },
  { filename: "receipt-sol-2026-0418.pdf", label: "Receipt · order #0418",     intent: "receipt" },
];
