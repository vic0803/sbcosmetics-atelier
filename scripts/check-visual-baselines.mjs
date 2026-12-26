import { readFileSync } from "node:fs";
import { join } from "node:path";

// These two routes must render different content at every reference width.
const dir = process.argv[2] ?? "e2e/__screenshots__";
for (const width of [375, 768, 1024, 1440, 1920]) {
  const read = (route) => readFileSync(join(dir, `${route}-${width}.png`));
  const checkout = read("checkout");
  if (!checkout.length || checkout.equals(read("catalog"))) {
    throw new Error(`Invalid checkout reference at ${width}px. Check cart fixture and redirects.`);
  }
}
console.log("Checkout and catalog references are distinct on all five widths.");
