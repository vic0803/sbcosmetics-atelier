import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import manifest from "../src/generated/image-manifest.json";
import { imageSrcSet } from "../src/lib/responsive-image";

const root = process.cwd();
type Entry = { w: number; h: number; widths: number[]; ext: string };
const entries = Object.entries(manifest as Record<string, Entry>);

test("every bundled JPG/PNG has responsive variants on disk", () => {
  assert.ok(entries.length > 40, "manifest looks empty; run npm run images");
  const missing: string[] = [];
  for (const [key, e] of entries) {
    assert.ok(e.widths.length > 0, key);
    assert.ok(e.widths.every((w) => w <= e.w), `${key}: never upscale`);
    for (const w of e.widths) {
      const file = path.join(root, "public", key.replace(/^\/assets\//, "_img/assets/").replace(/\.(jpe?g|png)$/i, `-${w}.${e.ext}`));
      if (!fs.existsSync(file)) missing.push(file);
    }
  }
  assert.deepEqual(missing, []);
});

test("seamless dark packshots keep JPEG variants (WebP shifts the #0F1922 background)", () => {
  const dark = entries.filter(([k]) => /-dark\.jpe?g$/i.test(k));
  assert.ok(dark.length >= 6);
  assert.ok(dark.every(([, e]) => e.ext === "jpg"));
});

test("imageSrcSet builds width descriptors and ignores non-bundled images", () => {
  const set = imageSrcSet("/assets/products/serum-gel.jpg?v=3");
  assert.ok(set && /\/_img\/assets\/products\/serum-gel-384\.webp 384w/.test(set));
  assert.equal(imageSrcSet("/uploads/products/x.webp"), undefined);
  assert.equal(imageSrcSet("https://cdn.example.com/a.jpg"), undefined);
  assert.equal(imageSrcSet(undefined), undefined);
});

test("every storefront <img> with srcSet also declares sizes", () => {
  const offenders: string[] = [];
  const walk = (d: string) => {
    for (const e of fs.readdirSync(path.join(root, d), { withFileTypes: true })) {
      const rel = path.join(d, e.name);
      if (e.isDirectory()) walk(rel);
      else if (rel.endsWith(".tsx")) {
        const src = fs.readFileSync(path.join(root, rel), "utf8");
        for (const m of src.matchAll(/<(?:motion\.)?img\b[\s\S]*?\/>/g)) {
          if (/srcSet=\{imageSrcSet/.test(m[0]) && !/\bsizes=/.test(m[0])) offenders.push(rel);
        }
      }
    }
  };
  walk("src");
  assert.deepEqual(offenders, [], "without sizes the browser assumes 100vw and downloads the largest variant");
});
