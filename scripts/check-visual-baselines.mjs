import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const BASE_ROUTES = [
  "home",
  "catalog",
  "product",
  "checkout",
  "account",
  "contacts",
  "atelier",
  "journal",
  "ui-kit",
  "header",
];
const BASE_WIDTHS = [375, 768, 1024, 1440, 1920];
const EXTENDED_BASELINES = [
  "home-en-1440",
  "catalog-en-1280",
  "privacy-uk-320",
  "catalog-uk-1366",
  "catalog-uk-2560",
];

const dir = process.argv[2] ?? "e2e/__screenshots__";
const expected = [
  ...BASE_WIDTHS.flatMap((width) => BASE_ROUTES.map((route) => `${route}-${width}.png`)),
  ...EXTENDED_BASELINES.map((name) => `${name}.png`),
];

const extra = readdirSync(dir).filter((f) => f.endsWith(".png") && !expected.includes(f));
if (extra.length > 0) {
  throw new Error(`Unexpected PNG snapshots in ${dir}: ${extra.join(", ")}`);
}

const hashes = new Map();
for (const name of expected) {
  const fullPath = join(dir, name);
  const bytes = readFileSync(fullPath);
  const image = sharp(bytes, { failOn: "warning" });
  const { width, height, format } = await image.metadata();
  const expectedWidth = Number(name.match(/(\d+)\.png$/)?.[1]);
  if (format !== "png" || width !== expectedWidth || !height) {
    throw new Error(
      `Invalid snapshot format/dimensions for ${name}: format=${format}, width=${width} (expected ${expectedWidth}), height=${height}`
    );
  }
  // Force full PNG decode to catch truncated or corrupted files.
  await image.resize(1, 1).toBuffer();

  const hash = createHash("sha256").update(bytes).digest("hex");
  if (hashes.has(hash)) {
    throw new Error(`Identical visual baselines detected: ${hashes.get(hash)} and ${name}`);
  }
  hashes.set(hash, name);
}

console.log(
  `Validated all ${expected.length} unique, decoded PNG baselines (exact widths, zero extras, zero duplicates).`
);
