#!/usr/bin/env node
/**
 * Risk-based impact analyzer: inspects git diff (working tree or HEAD~1..HEAD)
 * and outputs the required Verification Level (L1–L4) and affected routes.
 */
import { execSync } from "node:child_process";

function getChangedFiles() {
  const wt = execSync("git status --porcelain", { encoding: "utf8" })
    .split("\n")
    .filter(Boolean)
    .map((l) => l.slice(3).replace(/^.* -> /, "").trim());
  if (wt.length > 0) return { source: "working-tree", files: wt };

  try {
    const last = execSync("git diff --name-only HEAD~1..HEAD", { encoding: "utf8" })
      .split("\n")
      .filter(Boolean);
    return { source: "HEAD~1..HEAD", files: last };
  } catch {
    return { source: "none", files: [] };
  }
}

const GLOBAL_L4 = [
  /^src\/styles\//,
  /^src\/app\/globals\.css$/,
  /^src\/app\/layout\.tsx$/,
  /^src\/lib\/cn\.ts$/,
  /^src\/components\/ui\//,
  /^src\/components\/forms\//,
  /^src\/components\/(Header|Footer|AppShell|MobileBottomBar|SlideSheet|ProductCard)\.tsx$/,
  /^package\.json$/,
  /^next\.config\.ts$/,
];

const ROUTE_MAP = [
  { re: /HomeClient|CreamAlchemySection|SilkVeilHero|src\/app\/page\.tsx/, route: "/" },
  { re: /CatalogClient|src\/app\/catalog/, route: "/catalog" },
  { re: /ProductDetailClient|src\/app\/product/, route: "/product/serum-gel" },
  { re: /CheckoutClient|NovaPoshta|src\/app\/checkout/, route: "/checkout" },
  { re: /Account|AuthPanel|ProfileDelivery|src\/app\/account/, route: "/account" },
  { re: /ContactsClient|ContactModal|src\/app\/contacts/, route: "/contacts" },
  { re: /AtelierClient|src\/app\/atelier/, route: "/atelier" },
  { re: /Journal|src\/app\/journal/, route: "/journal" },
  { re: /Quiz|RitualQuizWidget|src\/app\/quiz/, route: "/quiz" },
  { re: /UiKitClient|src\/app\/dev\/ui-kit/, route: "/dev/ui-kit" },
];

const { source, files } = getChangedFiles();
if (files.length === 0) {
  console.log("No changed files detected. Required level: L1 (npm run verify:l1)");
  process.exit(0);
}

let level = "L1";
const reasons = [];
const routes = new Set();

for (const f of files) {
  if (GLOBAL_L4.some((re) => re.test(f))) {
    level = "L4";
    reasons.push(`global/shared: ${f}`);
  }
  for (const m of ROUTE_MAP) {
    if (m.re.test(f)) {
      routes.add(m.route);
      if (level === "L1" || level === "L2") level = "L3";
    }
  }
  if (/^src\/components\//.test(f) && level === "L1") {
    level = "L2";
    reasons.push(`component: ${f}`);
  }
}

const cmd = {
  L1: "npm run verify:l1",
  L2: "npm run verify:l2",
  L3: "npm run verify:l3",
  L4: "npm run verify:l4",
}[level];

console.log(`Impact scan (${source}): ${files.length} file(s) changed`);
console.log(`Required level: ${level} -> ${cmd}`);
if (routes.size) console.log(`Affected routes: ${[...routes].join(", ")}`);
if (reasons.length) console.log(`Triggers: ${reasons.slice(0, 5).join("; ")}`);
