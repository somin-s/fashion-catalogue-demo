#!/usr/bin/env node
/**
 * Solène — demo fixture builder.
 *
 *   node scripts/build-pdf-fixtures.mjs
 *
 * Generates the 4 hand-authored sample files M5 drops are demoed against,
 * into /public/demo-fixtures/. Each file's filename also serves as the
 * intent key for lib/ai/fixtures.ts matchFixture().
 *
 * Files:
 *   - outfit-brief-provence.pdf   ←  garden wedding text brief
 *   - size-chart-zara.pdf         ←  external brand size table
 *   - receipt-sol-2026-0418.pdf   ←  order confirmation PDF
 *   - style-board-rouje.jpg       ←  copy of an existing product photo as a tear-sheet
 *
 * Idempotent: skips files that already exist.
 */

import { mkdir, writeFile, access, copyFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const OUT_DIR = join(ROOT, "public", "demo-fixtures");

const exists = async (p) => {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
};

async function pdfTextDoc(lines, opts = {}) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]); // A4
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const fontIt = await pdf.embedFont(StandardFonts.HelveticaOblique);

  let y = page.getHeight() - 72;
  for (const line of lines) {
    const f = line.bold ? fontBold : line.italic ? fontIt : font;
    const size = line.size ?? 11;
    const text = line.text ?? "";
    if (text === "") {
      y -= line.size ?? 14;
      continue;
    }
    page.drawText(text, {
      x: 72,
      y,
      size,
      font: f,
      color: rgb(0.1, 0.1, 0.1),
    });
    y -= (line.lineHeight ?? size + 6);
    if (y < 80) break;
  }

  pdf.setTitle(opts.title ?? "Solène fixture");
  pdf.setAuthor("Solène — Été 2026");
  return await pdf.save();
}

async function buildOutfitBrief() {
  const dest = join(OUT_DIR, "outfit-brief-provence.pdf");
  if (await exists(dest)) return console.log("✓ outfit-brief-provence.pdf exists, skipping");
  const bytes = await pdfTextDoc(
    [
      { text: "OUTFIT BRIEF", size: 14, bold: true },
      { text: "" },
      { text: "Occasion: Garden wedding, Provence", size: 12 },
      { text: "Date: Saturday, 14 July 2026 — daytime ceremony, late-afternoon reception" },
      { text: "Venue: Stone château with lavender garden, outdoor seating" },
      { text: "Weather forecast: hot and dry, 32°C, light breeze" },
      { text: "" },
      { text: "Dress code: Non-bridal. Anything but white, cream, or pale ivory." },
      { text: "Comfortable for walking on grass (no stilettos)." },
      { text: "Will be photographed extensively — flattering on camera." },
      { text: "" },
      { text: "Personal notes:", bold: true },
      { text: "I run warm. Linen or silk only — no synthetics." },
      { text: "I'm 5'8\", normally a Solène 36 or 38." },
      { text: "I'd like a head-to-toe look: dress, shoes, bag, earrings." },
      { text: "" },
      { text: "— Sample shopper, the bride's friend", italic: true, size: 10 },
    ],
    { title: "Outfit brief — Provence wedding" },
  );
  await writeFile(dest, bytes);
  console.log("✓ outfit-brief-provence.pdf written");
}

async function buildSizeChart() {
  const dest = join(OUT_DIR, "size-chart-zara.pdf");
  if (await exists(dest)) return console.log("✓ size-chart-zara.pdf exists, skipping");

  const rows = [
    ["Size",   "Bust (cm)", "Waist (cm)", "Hip (cm)"],
    ["XS",     "82-86",     "62-66",      "88-92"],
    ["S",      "86-90",     "66-70",      "92-96"],
    ["M",      "90-94",     "70-74",      "96-100"],
    ["L",      "94-98",     "74-78",      "100-104"],
    ["XL",     "98-104",    "78-84",      "104-110"],
  ];

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

  page.drawText("ZARA — WOMEN'S SIZE GUIDE", {
    x: 72, y: 760, size: 14, font: fontBold, color: rgb(0.1, 0.1, 0.1),
  });
  page.drawText("Measurements in centimetres. All garments are pre-shrunk.", {
    x: 72, y: 738, size: 10, font, color: rgb(0.35, 0.35, 0.35),
  });

  const startY = 690;
  const colW = [80, 110, 110, 110];
  const colX = [72, 72 + 80, 72 + 80 + 110, 72 + 80 + 110 + 110];
  rows.forEach((row, ri) => {
    const y = startY - ri * 28;
    row.forEach((cell, ci) => {
      page.drawText(cell, {
        x: colX[ci] + 6,
        y: y + 6,
        size: 11,
        font: ri === 0 ? fontBold : font,
        color: rgb(0.1, 0.1, 0.1),
      });
    });
    // Row separator
    page.drawLine({
      start: { x: 72, y },
      end:   { x: 72 + colW.reduce((a, b) => a + b, 0), y },
      thickness: 0.5,
      color: rgb(0.7, 0.7, 0.7),
    });
  });

  page.drawText("Tops & dresses: based on bust. Bottoms: based on waist.", {
    x: 72, y: 540, size: 9, font, color: rgb(0.4, 0.4, 0.4),
  });

  pdf.setTitle("Zara — Women's size guide");
  pdf.setAuthor("Zara");
  await writeFile(dest, await pdf.save());
  console.log("✓ size-chart-zara.pdf written");
}

async function buildReceipt() {
  const dest = join(OUT_DIR, "receipt-sol-2026-0418.pdf");
  if (await exists(dest)) return console.log("✓ receipt-sol-2026-0418.pdf exists, skipping");

  const bytes = await pdfTextDoc(
    [
      { text: "Solène — Paris", size: 14, bold: true },
      { text: "Confirmation de commande / Order confirmation", size: 10, italic: true },
      { text: "" },
      { text: "Order:    SOL-2000-0001", size: 11 },
      { text: "Date:     12 April 2026" },
      { text: "Customer: Sample Shopper 1" },
      { text: "Email:    demo@example.invalid" },
      { text: "" },
      { text: "ITEMS", bold: true },
      { text: "1 × Marin Knit Tee · size S · €95.00" },
      { text: "1 × Paris Ballet Flat · size 37 · €245.00" },
      { text: "" },
      { text: "Subtotal:  €340.00" },
      { text: "Shipping:  Free (over €200 EU)" },
      { text: "Total:     €340.00", bold: true },
      { text: "" },
      { text: "Status: delivered 18 April 2026" },
      { text: "" },
      { text: "Returns within 30 days — drop the receipt on the stylist panel.", italic: true, size: 10 },
      { text: "" },
      { text: "Merci.", italic: true, size: 10 },
    ],
    { title: "Solène — Order SOL-2000-0001" },
  );
  await writeFile(dest, bytes);
  console.log("✓ receipt-sol-2026-0418.pdf written");
}

async function copyStyleBoard() {
  const dest = join(OUT_DIR, "style-board-rouje.jpg");
  if (await exists(dest)) return console.log("✓ style-board-rouje.jpg exists, skipping");
  // Reuse an existing product photo as a "Rouje-style tear sheet".
  const source = join(ROOT, "public", "images", "products", "rouge-bias-slip", "hero.jpg");
  if (!(await exists(source))) {
    console.warn(
      "⚠ style-board source missing — run download-product-images.mjs first to populate /public/images/products/",
    );
    return;
  }
  await copyFile(source, dest);
  console.log("✓ style-board-rouje.jpg copied from rouge-bias-slip/hero.jpg");
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });
  await buildOutfitBrief();
  await buildSizeChart();
  await buildReceipt();
  await copyStyleBoard();
  console.log("\nDone. Drop these onto the co-pilot panel to demo M5.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
