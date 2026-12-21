#!/usr/bin/env node
/**
 * Build-time responsive images (works for the Node server and the static GitHub Pages export).
 *
 * For every JPG/PNG under public/assets it writes variants at several widths to
 * public/_img/<same path>-<width>.<ext> and a manifest at src/generated/image-manifest.json:
 *   { "/assets/products/serum-gel.jpg": { "w": 896, "h": 673, "widths": [384, 640, 896], "ext": "webp" } }
 *
 * Format: WebP, except seamless dark packshots (*-dark.jpg) and video posters (*-poster.jpg). Lossy WebP shifts their flat
 * #0F1922 background by up to 2/255 (YUV rounding), which shows as a seam against the CSS
 * background, so those get mozjpeg variants that stay within 1/255 like the originals.
 * Components turn the manifest into srcSet via src/lib/responsive-image.ts.
 *
 * Incremental: a variant is only re-encoded when its source is newer. Runs from
 * postinstall / predev / prebuild; `--force` re-encodes everything.
 */
import fs from "node:fs/promises";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import sharp from "sharp";

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, "public", "assets");
const OUT_DIR = path.join(ROOT, "public", "_img");
const MANIFEST = path.join(ROOT, "src", "generated", "image-manifest.json");
const WIDTHS = [384, 640, 960, 1280, 1920];
const FORCE = process.argv.includes("--force");

async function walk(dir) {
  const out = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else if (/\.(jpe?g|png)$/i.test(e.name)) out.push(p);
  }
  return out;
}

const isFresh = (out, srcMtime) => !FORCE && existsSync(out) && statSync(out).mtimeMs >= srcMtime;

async function main() {
  const t0 = Date.now();
  const files = (await walk(SRC_DIR)).sort();
  const manifest = {};
  let encoded = 0;
  let bytesIn = 0;
  let bytesOut = 0;

  for (const file of files) {
    const rel = path.relative(path.join(ROOT, "public"), file).split(path.sep).join("/"); // assets/...
    const key = `/${rel}`;
    const srcStat = statSync(file);
    const meta = await sharp(file).metadata();
    const width = meta.width ?? 0;
    const height = meta.height ?? 0;
    if (!width || !height) continue;

    const isPng = /\.png$/i.test(file);
    // Flat backgrounds that must match CSS colours or the first video frame stay JPEG
    const ext = /-(dark|poster)\.jpe?g$/i.test(file) ? "jpg" : "webp";
    // Never upscale; always include the original width so the largest candidate is lossless in size
    const widths = [...new Set([...WIDTHS.filter((w) => w < width), Math.min(width, WIDTHS.at(-1))])].sort((a, b) => a - b);
    const base = rel.replace(/\.(jpe?g|png)$/i, "");

    for (const w of widths) {
      const out = path.join(OUT_DIR, `${base}-${w}.${ext}`);
      if (isFresh(out, srcStat.mtimeMs)) {
        bytesOut += statSync(out).size;
        continue;
      }
      await fs.mkdir(path.dirname(out), { recursive: true });
      const pipeline = sharp(file).resize({ width: w, withoutEnlargement: true });
      if (ext === "jpg") await pipeline.jpeg({ quality: 85, mozjpeg: true }).toFile(out);
      else
        await pipeline
          .webp(isPng ? { quality: 90, alphaQuality: 100, effort: 5 } : { quality: 78, effort: 5, smartSubsample: true })
          .toFile(out);
      encoded++;
      bytesOut += statSync(out).size;
    }
    bytesIn += srcStat.size;
    manifest[key] = { w: width, h: height, widths, ext };
  }

  await fs.mkdir(path.dirname(MANIFEST), { recursive: true });
  const json = `${JSON.stringify(manifest, null, 2)}\n`;
  const prev = existsSync(MANIFEST) ? await fs.readFile(MANIFEST, "utf8") : "";
  if (prev !== json) await fs.writeFile(MANIFEST, json);

  const mb = (n) => (n / 1024 / 1024).toFixed(1);
  console.log(
    `[images] ${files.length} sources (${mb(bytesIn)} MB) -> ${Object.values(manifest).reduce((a, m) => a + m.widths.length, 0)} variants (${mb(bytesOut)} MB), ${encoded} encoded in ${((Date.now() - t0) / 1000).toFixed(1)}s`
  );
}

main().catch((err) => {
  console.error("[images] failed:", err);
  process.exit(1);
});
