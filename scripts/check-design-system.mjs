#!/usr/bin/env node
/**
 * Design-system guard for the storefront (see docs/DESIGN_SYSTEM.md).
 *
 * Scans storefront .tsx files and blocks NEW violations of the design-system rules.
 * Existing violations are frozen in design-system.baseline.json (count per rule per file):
 *   - more than the baseline  -> fail (a new violation was added)
 *   - fewer than the baseline -> pass, and suggests tightening the baseline
 *
 * Usage:
 *   npm run check:design-system             # check
 *   npm run check:design-system -- --update # rewrite the baseline with current counts
 *   npm run check:design-system -- --list   # print every current violation
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT = process.cwd();
const BASELINE_FILE = path.join(ROOT, "design-system.baseline.json");
const SCAN_DIRS = ["src/components", "src/app"];
// Admin back office has its own legacy palette and is not governed by the storefront system yet
const EXCLUDE = [/[\\/]admin[\\/]/];

/** Colours that are allowed as literals: studio backgrounds matched to photos, Google logo. */
const ALLOWED_COLOR_LITERALS = new Set(["F6F0E9", "F5F2EB", "4285F4", "34A853", "FBBC05", "EA4335"]);

/** CSS property groups set by each sb-* class (used by the token-conflict rule). */
const SB_TOKENS = {
  "sb-page-title": ["size", "leading", "tracking"],
  "sb-section-title-large": ["size", "leading", "tracking"],
  "sb-section-title": ["size", "leading", "tracking"],
  "sb-section-title-compact": ["size", "leading", "tracking"],
  "sb-subsection-title": ["size", "leading", "tracking"],
  "sb-card-title": ["size", "leading"],
  "sb-product-price": ["size", "leading"],
  "sb-lead": ["size", "leading"],
  "sb-body": ["size", "leading"],
  "sb-body-secondary": ["size", "leading"],
  "sb-eyebrow": ["size", "leading", "tracking", "weight", "case"],
  eyebrow: ["size", "leading", "tracking", "weight", "case"],
  "sb-label": ["size", "leading"],
  "sb-button-text": ["size", "leading"],
  "sb-meta": ["size", "leading"],
  "sb-micro": ["size", "leading"],
  "sb-section-compact": ["pt", "pb"],
  "sb-section-standard": ["pt", "pb"],
  "sb-section-editorial": ["pt", "pb"],
  "sb-page-top": ["pt"],
  "sb-page-top-breadcrumb": ["pt"],
};

const utilityGroups = (u) => {
  if (/^text-(xs|sm|base|lg|[2-9]?xl|\[[0-9.]+(px|rem|em|vw)\]|\[clamp.*\]|\(length:.*\))$/.test(u)) return ["size"];
  if (/^leading-/.test(u)) return ["leading"];
  if (/^tracking-/.test(u)) return ["tracking"];
  if (/^font-(thin|light|normal|medium|semibold|bold|extrabold|black)$/.test(u)) return ["weight"];
  if (/^(uppercase|lowercase|capitalize|normal-case)$/.test(u)) return ["case"];
  if (/^py-/.test(u)) return ["pt", "pb"];
  if (/^pt-/.test(u)) return ["pt"];
  if (/^pb-/.test(u)) return ["pb"];
  return [];
};

const isCommentLine = (line) => /^\s*(\/\/|\/\*|\*|\{\/\*)/.test(line);
const classStrings = (line) => line.match(/"[^"]*"|`[^`]*`|'[^']*'/g) ?? [];
const tokensOf = (s) => s.slice(1, -1).replace(/\$\{[^}]*\}/g, " ").split(/\s+/).filter(Boolean);
const bare = (t) => t.replace(/^(?:[a-z0-9-]+:|\[[^\]]+\]:)+/, "").replace(/^!/, "");

/**
 * Rules: each returns the offending snippets found on one source line.
 * Rule ids are stable keys in the baseline file.
 */
const RULES = {
  "tailwind-text-scale": {
    title: "Legacy Tailwind text-xs / text-sm / text-base (use sb-label / sb-body / sb-lead or text-(length:--sb-font-*))",
    check(line) {
      if (isCommentLine(line)) return [];
      const hits = [];
      for (const s of classStrings(line)) {
        for (const t of tokensOf(s)) {
          if (/^text-(xs|sm|base)$/.test(bare(t))) hits.push(t);
        }
      }
      return hits;
    },
  },
  "font-size-literal": {
    title: "Hard-coded font size (use an sb-* typography class or text-(length:--sb-font-*))",
    check(line) {
      if (isCommentLine(line)) return [];
      const hits = [];
      for (const s of classStrings(line)) {
        for (const t of tokensOf(s)) {
          const b = bare(t);
          if (/^text-\[(?:[0-9.]+(?:px|rem|em|vw)|clamp\(|calc\(|min\(|max\(|length:)/.test(b) && !b.includes("--sb-font-")) {
            hits.push(t);
          }
        }
      }
      return hits;
    },
  },
  "color-literal": {
    title: "Raw colour literal (use a token from src/styles/colors.css / globals.css @theme)",
    check(line) {
      if (isCommentLine(line)) return [];
      const hits = [];
      for (const m of line.matchAll(/#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-zA-Z_-])/g)) {
        if (!ALLOWED_COLOR_LITERALS.has(m[1].toUpperCase())) hits.push(m[0]);
      }
      // also catches arbitrary values such as shadow-[0_12px_32px_rgba(15,25,34,0.14)]
      for (const m of line.matchAll(/(?<![a-zA-Z])(rgba?|hsla?|oklch|oklab)\(/g)) hits.push(`${m[1]}(`);
      return hits;
    },
  },
  "container-override": {
    title: "sb-container combined with its own width / gutter utilities (max-w-*, mx-*, px-*, w-*)",
    check(line) {
      const hits = [];
      for (const s of classStrings(line)) {
        const toks = tokensOf(s);
        if (!toks.includes("sb-container")) continue;
        for (const t of toks) {
          if (/^(max-w-|mx-|px-|w-)/.test(bare(t))) hits.push(t);
        }
      }
      return hits;
    },
  },
  "token-conflict": {
    title: "sb-* token and a utility setting the same property on one element (pick one)",
    check(line) {
      const hits = [];
      for (const s of classStrings(line)) {
        const toks = tokensOf(s);
        const props = new Set(toks.flatMap((t) => SB_TOKENS[t] ?? []));
        if (!props.size) continue;
        for (const t of toks) {
          const b = bare(t);
          if (SB_TOKENS[b] || b.startsWith("sb-")) continue;
          if (utilityGroups(b).some((p) => props.has(p))) hits.push(t);
        }
      }
      return hits;
    },
  },
};

function listFiles() {
  const out = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (p.endsWith(".tsx") && !EXCLUDE.some((re) => re.test(p))) out.push(p);
    }
  };
  for (const d of SCAN_DIRS) walk(path.join(ROOT, d));
  return out.sort();
}

function scan() {
  /** @type {Record<string, Record<string, {count: number, lines: string[]}>>} */
  const result = Object.fromEntries(Object.keys(RULES).map((r) => [r, {}]));
  for (const abs of listFiles()) {
    const rel = path.relative(ROOT, abs).split(path.sep).join("/");
    const content = fs.readFileSync(abs, "utf8");
    const lines = content.split("\n");
    lines.forEach((line, i) => {
      for (const [id, rule] of Object.entries(RULES)) {
        const hits = rule.check(line);
        if (!hits.length) continue;
        const entry = (result[id][rel] ??= { count: 0, lines: [] });
        entry.count += hits.length;
        entry.lines.push(`${rel}:${i + 1}  ${hits.join(" ")}`);
      }
    });
    // Also inspect multi-line className={`...`} template literals for cross-line container-override / token-conflict
    for (const m of content.matchAll(/className\s*=\s*\{\s*`([^`]*\n[^`]*)`/g)) {
      const snippet = m[1];
      const lineNo = content.slice(0, m.index).split("\n").length;
      const flat = `"${snippet.replace(/\$\{[^}]*\}/g, " ").replace(/\s+/g, " ")}"`;
      for (const id of ["container-override", "token-conflict"]) {
        const hits = RULES[id].check(flat);
        if (!hits.length) continue;
        // Avoid double-counting if the single-line pass already recorded hits on the same span
        const spanLines = snippet.split("\n").length;
        const entry = (result[id][rel] ??= { count: 0, lines: [] });
        const already = entry.lines.some((l) => {
          const ln = Number(l.split(":")[1]?.split(/\s/)[0]);
          return ln >= lineNo && ln < lineNo + spanLines;
        });
        if (already) continue;
        entry.count += hits.length;
        entry.lines.push(`${rel}:${lineNo}  ${hits.join(" ")}`);
      }
    }
  }
  return result;
}

function toBaseline(result) {
  return Object.fromEntries(
    Object.entries(result).map(([id, files]) => [
      id,
      Object.fromEntries(Object.entries(files).map(([f, v]) => [f, v.count])),
    ])
  );
}

const args = new Set(process.argv.slice(2));
const result = scan();

if (args.has("--update")) {
  fs.writeFileSync(BASELINE_FILE, `${JSON.stringify(toBaseline(result), null, 2)}\n`);
  const totals = Object.entries(result).map(([id, f]) => `${id}: ${Object.values(f).reduce((a, v) => a + v.count, 0)}`);
  console.log(`Baseline written to design-system.baseline.json (${totals.join(", ")})`);
  process.exit(0);
}

if (args.has("--list")) {
  for (const [id, files] of Object.entries(result)) {
    const all = Object.values(files).flatMap((v) => v.lines);
    console.log(`\n## ${id} (${all.length} lines) — ${RULES[id].title}`);
    for (const l of all) console.log(`  ${l}`);
  }
  process.exit(0);
}

const baseline = fs.existsSync(BASELINE_FILE) ? JSON.parse(fs.readFileSync(BASELINE_FILE, "utf8")) : {};
const failures = [];
const improvable = [];
const summary = [];

for (const [id, files] of Object.entries(result)) {
  const base = baseline[id] ?? {};
  let current = 0;
  let allowed = 0;
  for (const f of new Set([...Object.keys(files), ...Object.keys(base)])) {
    const now = files[f]?.count ?? 0;
    const was = base[f] ?? 0;
    current += now;
    allowed += was;
    if (now > was) failures.push({ id, file: f, now, was, lines: files[f].lines });
    else if (now < was) improvable.push(`${id}: ${f} ${was} -> ${now}`);
  }
  summary.push(`${id}: ${current}/${allowed}`);
}

console.log(`Design system check — current/baseline: ${summary.join(" · ")}`);

if (improvable.length) {
  console.log(`\nFewer violations than the baseline (${improvable.length} file(s)). Lock the progress in with:`);
  console.log("  npm run check:design-system -- --update");
}

if (failures.length) {
  console.error("\n✖ New design-system violations (see docs/DESIGN_SYSTEM.md):");
  for (const f of failures) {
    console.error(`\n  [${f.id}] ${RULES[f.id].title}`);
    console.error(`  ${f.file}: ${f.now} found, baseline allows ${f.was}`);
    for (const l of f.lines) console.error(`    ${l}`);
  }
  console.error("\nFix the new lines. Only if the exception is intentional, document it in docs/DESIGN_SYSTEM.md and run --update.");
  process.exit(1);
}

console.log("✔ No new design-system violations.");
