#!/usr/bin/env node
/**
 * Solène — product image downloader (Pexels).
 *
 *   node --env-file=.env.local scripts/download-product-images.mjs
 *
 * Requires:
 *   PEXELS_API_KEY  in .env.local (https://www.pexels.com/api/, free: 200 req/hr · 20k/mo)
 *
 * Behaviour:
 *   - Reads /src/data/products.json
 *   - Per category, runs one Pexels search to build a photo pool (≤80 photos)
 *   - Per product, deterministically picks 4 distinct photos by hash(slug + slot)
 *   - Saves as .jpg under /public/images/products/{slug}/{hero,side,detail,styled}.jpg
 *     (Pexels src is always JPEG — webp conversion would need sharp)
 *   - Rewrites products.json image paths to .jpg in-place on first download
 *   - Idempotent: existing files are skipped. Attribution merged into credits.json
 */

import { mkdir, writeFile, access, readFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const SEED = join(ROOT, "src/data/products.json");
const OUT_DIR = join(ROOT, "public/images/products");
const CREDITS_OUT = join(ROOT, "public/images/credits.json");

const SLOTS = ["hero", "side", "detail", "styled"];
const POOL_SIZE = 60;

// Editorial-tuned Pexels queries per category. Tune to taste.
const CATEGORY_QUERIES = {
  dresses: "linen dress editorial fashion woman",
  tops: "silk blouse minimal editorial fashion",
  bottoms: "linen trousers wide leg editorial fashion",
  knitwear: "knit sweater minimal woman fashion",
  outerwear: "trench coat editorial fashion",
  shoes: "leather ballet flat minimal still life",
  accessories: "silk scarf editorial minimal still life",
};

const KEY = process.env.PEXELS_API_KEY;
if (!KEY) {
  console.error(
    "✗ Missing PEXELS_API_KEY. Add it to .env.local (free key at https://www.pexels.com/api/)\n" +
      "  then run:  node --env-file=.env.local scripts/download-product-images.mjs",
  );
  process.exit(1);
}

const fileExists = async (p) => {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
};

const searchPexels = async (query, count = POOL_SIZE) => {
  const url = new URL("https://api.pexels.com/v1/search");
  url.searchParams.set("query", query);
  url.searchParams.set("per_page", String(count));
  url.searchParams.set("orientation", "portrait");
  const res = await fetch(url, { headers: { Authorization: KEY } });
  if (!res.ok) throw new Error(`Pexels search "${query}" → HTTP ${res.status}`);
  const data = await res.json();
  return (data.photos ?? []).map((p) => ({
    id: p.id,
    // Pexels supports ?w=N&h=N&fit=crop on src URLs. Take a 1200×1500 portrait crop.
    url: `${p.src.large2x}?auto=compress&cs=tinysrgb&w=1200&h=1500&fit=crop`,
    photographer: p.photographer,
    photographerUrl: p.photographer_url,
    pageUrl: p.url,
    alt: p.alt ?? "",
  }));
};

const downloadTo = async (url, dest) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Image download failed: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await mkdir(dirname(dest), { recursive: true });
  await writeFile(dest, buf);
  return buf.length;
};

/** Deterministic but distinct index per (slug, slot) so re-runs are stable. */
const pickIndex = (seed, pool, taken) => {
  for (let attempt = 0; attempt < 16; attempt++) {
    const h = crypto.createHash("sha1").update(`${seed}:${attempt}`).digest("hex");
    const idx = parseInt(h.slice(0, 8), 16) % pool.length;
    if (!taken.has(idx)) return idx;
  }
  const h = crypto.createHash("sha1").update(seed).digest("hex");
  return parseInt(h.slice(0, 8), 16) % pool.length;
};

const main = async () => {
  const products = JSON.parse(await readFile(SEED, "utf8"));
  await mkdir(OUT_DIR, { recursive: true });

  // Build a search pool per category (1 API call per category).
  const pools = {};
  for (const [category, query] of Object.entries(CATEGORY_QUERIES)) {
    const inCat = products.filter((p) => p.category === category);
    if (inCat.length === 0) continue;
    console.log(`\n[${category}] ${inCat.length} products — searching "${query}"`);
    try {
      pools[category] = await searchPexels(query, POOL_SIZE);
      console.log(`  pool size: ${pools[category].length}`);
    } catch (err) {
      console.warn(`  ⚠ ${err.message ?? err}`);
    }
  }

  const credits = [];
  let totalDownloaded = 0;
  let totalSkipped = 0;

  for (const product of products) {
    const pool = pools[product.category];
    if (!pool || pool.length === 0) continue;

    const productDir = join(OUT_DIR, product.slug);
    const taken = new Set();

    for (const slot of SLOTS) {
      const dest = join(productDir, `${slot}.jpg`);
      if (await fileExists(dest)) {
        totalSkipped++;
        continue;
      }
      const idx = pickIndex(`${product.slug}:${slot}`, pool, taken);
      taken.add(idx);
      const photo = pool[idx];

      try {
        const bytes = await downloadTo(photo.url, dest);
        totalDownloaded++;
        credits.push({
          slug: product.slug,
          slot,
          file: `/images/products/${product.slug}/${slot}.jpg`,
          photographer: photo.photographer,
          photographerUrl: photo.photographerUrl,
          source: "pexels",
          pexelsId: photo.id,
          pageUrl: photo.pageUrl,
        });
        console.log(
          `  ${product.slug}/${slot}.jpg  ${(bytes / 1024).toFixed(0)} KB · ${photo.photographer}`,
        );
      } catch (err) {
        console.warn(`  ⚠ ${product.slug}/${slot} — ${err.message ?? err}`);
      }
    }
  }

  // Rewrite products.json image paths from .webp → .jpg if needed (in-place, idempotent).
  let pathPatchCount = 0;
  for (const product of products) {
    if (!pools[product.category]) continue;
    const newImages = SLOTS.map((s) => `/images/products/${product.slug}/${s}.jpg`);
    if (JSON.stringify(product.images) !== JSON.stringify(newImages)) {
      product.images = newImages;
      pathPatchCount++;
    }
  }
  if (pathPatchCount > 0) {
    await writeFile(SEED, JSON.stringify(products, null, 2) + "\n");
    console.log(`\n✓ products.json paths patched (.webp → .jpg) for ${pathPatchCount} products`);
  }

  // Merge with existing credits (preserve any hero-video attributions).
  let existing = [];
  try {
    existing = JSON.parse(await readFile(CREDITS_OUT, "utf8"));
  } catch {
    // first run
  }
  const byKey = new Map();
  for (const c of existing) byKey.set(`${c.slug ?? ""}:${c.slot ?? c.file ?? ""}`, c);
  for (const c of credits) byKey.set(`${c.slug}:${c.slot}`, c);
  await writeFile(CREDITS_OUT, JSON.stringify([...byKey.values()], null, 2));

  console.log(
    `\n✓ ${totalDownloaded} downloaded · ${totalSkipped} skipped (already present) · ${credits.length} credits written`,
  );
  console.log("  Refresh the browser to see new product photos.");
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
