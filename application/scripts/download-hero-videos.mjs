#!/usr/bin/env node
/**
 * Solène — hero video downloader (Pexels).
 *
 *   node --env-file=.env.local scripts/download-hero-videos.mjs
 *
 * Requires:
 *   PEXELS_API_KEY  in .env.local (https://www.pexels.com/api/, free: 200 req/hr)
 *
 * Behaviour:
 *   - For each clip in CLIPS, runs a Pexels video search with the curated query
 *   - Picks the smallest file with height >= 720 (smaller file = snappier landing)
 *   - Saves to /public/videos/{slug}.mp4
 *   - Idempotent: existing files are skipped
 *
 * The VideoHero + VideoScene components fall back to poster on missing files.
 */

import { mkdir, writeFile, stat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, "..", "public", "videos");

// Per-slug curated queries. Edit to taste; the landing references these slugs as:
//   /videos/hero.mp4         · landing video hero
//   /videos/scene-rooftop.mp4 · editorial scene 1 (left)
//   /videos/scene-cafe.mp4    · editorial scene 2 (right)
//   /videos/scene-olive.mp4   · (reserved for additional scenes)
const CLIPS = [
  { slug: "hero",          query: "silk fabric flowing slow motion", label: "Hero · silk drape" },
  { slug: "scene-rooftop", query: "woman rooftop summer paris",      label: "Scene · rooftop" },
  { slug: "scene-cafe",    query: "paris cafe woman summer",         label: "Scene · café" },
  { slug: "scene-olive",   query: "olive grove provence summer",     label: "Scene · olive grove" },
];

const KEY = process.env.PEXELS_API_KEY;
if (!KEY) {
  console.error(
    "✗ Missing PEXELS_API_KEY. Add it to .env.local (free key at https://www.pexels.com/api/)\n" +
      "  then run:  node --env-file=.env.local scripts/download-hero-videos.mjs",
  );
  process.exit(1);
}

async function alreadyDownloaded(file) {
  try {
    const s = await stat(file);
    return s.size > 0;
  } catch {
    return false;
  }
}

/** Pick the smallest mp4 file with height >= 720, or the largest available if none. */
function pickFile(files) {
  const mp4s = (files ?? []).filter((f) => f.file_type?.includes("mp4"));
  if (!mp4s.length) return null;
  const sorted = [...mp4s].sort((a, b) => (a.width ?? 0) - (b.width ?? 0));
  const big = sorted.find((f) => (f.height ?? 0) >= 720);
  return big ?? sorted[sorted.length - 1];
}

async function searchPexelsVideo(query) {
  const url = new URL("https://api.pexels.com/videos/search");
  url.searchParams.set("query", query);
  url.searchParams.set("per_page", "10");
  url.searchParams.set("orientation", "landscape");
  const res = await fetch(url, { headers: { Authorization: KEY } });
  if (!res.ok) throw new Error(`Pexels video search "${query}" → HTTP ${res.status}`);
  const data = await res.json();
  return data.videos ?? [];
}

async function download(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download ${url} → HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(dest, buf);
  return buf.length;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  for (const clip of CLIPS) {
    const dest = join(OUT_DIR, `${clip.slug}.mp4`);
    if (await alreadyDownloaded(dest)) {
      console.log(`✓ ${clip.slug} already present, skipping`);
      continue;
    }

    try {
      const videos = await searchPexelsVideo(clip.query);
      if (videos.length === 0) {
        console.warn(`⚠ ${clip.slug} — no results for "${clip.query}"`);
        continue;
      }
      // Walk results until we find one with a usable file
      let chosen = null;
      for (const v of videos) {
        const file = pickFile(v.video_files);
        if (file?.link) {
          chosen = { video: v, file };
          break;
        }
      }
      if (!chosen) {
        console.warn(`⚠ ${clip.slug} — no downloadable mp4 in any of ${videos.length} results`);
        continue;
      }
      const { video, file } = chosen;
      console.log(
        `⏵ ${clip.slug}  →  Pexels #${video.id}  (${file.width}×${file.height}, by ${video.user?.name ?? "unknown"})`,
      );
      const bytes = await download(file.link, dest);
      console.log(`✓ ${clip.slug} saved (${(bytes / 1024 / 1024).toFixed(1)} MB)`);
    } catch (err) {
      console.warn(`⚠ ${clip.slug} failed: ${err.message ?? err}`);
    }
  }

  console.log("\nDone. VideoHero falls back to poster on any still-missing files.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
