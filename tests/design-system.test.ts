import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

function listFiles(dir: string, ext: RegExp): string[] {
  const out: string[] = [];
  for (const e of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...listFiles(rel, ext));
    else if (ext.test(e.name)) out.push(rel);
  }
  return out;
}

const tsx = listFiles("src", /\.tsx$/);
const storefront = tsx.filter((f) => !f.includes(`${path.sep}admin${path.sep}`));

/** CSS property groups each sb-* token sets. */
const SB_TOKENS: Record<string, string[]> = {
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
  "sb-label": ["size", "leading"],
  "sb-button-text": ["size", "leading"],
  "sb-meta": ["size", "leading"],
  "sb-micro": ["size", "leading"],
  "sb-section-compact": ["pt", "pb"],
  "sb-section-standard": ["pt", "pb"],
  "sb-section-editorial": ["pt", "pb"],
};

const utilityGroups = (u: string): string[] => {
  if (/^text-(xs|sm|base|lg|[2-9]?xl|\[[0-9.]+(px|rem|vw)\]|\(length:.*\))$/.test(u)) return ["size"];
  if (/^leading-/.test(u)) return ["leading"];
  if (/^tracking-/.test(u)) return ["tracking"];
  if (/^py-/.test(u)) return ["pt", "pb"];
  if (/^pt-/.test(u)) return ["pt"];
  if (/^pb-/.test(u)) return ["pb"];
  return [];
};

test("sb-* typography and rhythm tokens are layered so utilities can override them", () => {
  for (const f of ["src/styles/typography.css", "src/styles/spacing.css"]) {
    const css = read(f);
    const layerAt = css.indexOf("@layer components");
    assert.ok(layerAt > 0, `${f} must wrap its classes in @layer components`);
    const firstClass = css.search(/^\s*\.sb-/m);
    assert.ok(firstClass > layerAt, `${f}: .sb-* classes must live inside @layer components`);
  }
});

test("no className mixes an sb-* token with a utility that sets the same property", () => {
  const conflicts: string[] = [];
  for (const f of tsx) {
    read(f).split("\n").forEach((line, i) => {
      for (const s of line.match(/"[^"]*\bsb-[^"]*"/g) ?? []) {
        const toks = s.slice(1, -1).split(/\s+/).filter(Boolean);
        const props = new Set(toks.flatMap((t) => SB_TOKENS[t] ?? []));
        if (!props.size) continue;
        const hits = toks.filter((t) => {
          const bare = t.replace(/^(?:[a-z0-9-]+:)+/, "");
          return !bare.startsWith("sb-") && utilityGroups(bare).some((p) => props.has(p));
        });
        if (hits.length) conflicts.push(`${f}:${i + 1} ${hits.join(" ")}`);
      }
    });
  }
  assert.deepEqual(conflicts, [], "pick either the token or the utility, not both");
});

test("storefront font sizes never shrink at a larger breakpoint", () => {
  // Theme scale from globals.css (@theme overrides text-xs/sm/base) + Tailwind defaults, in rem
  const THEME: Record<string, number> = {
    "text-xs": 0.875, "text-sm": 1, "text-base": 1.125, "text-lg": 1.125, "text-xl": 1.25,
    "text-2xl": 1.5, "text-3xl": 1.875, "text-4xl": 2.25, "text-5xl": 3, "text-6xl": 3.75,
  };
  const ORDER = ["", "sm", "md", "lg", "xl", "2xl"];
  const toRem = (tok: string): number | null => {
    if (THEME[tok] !== undefined) return THEME[tok];
    const m = tok.match(/^text-\[([0-9.]+)(px|rem)\]$/);
    return m ? (m[2] === "px" ? Number(m[1]) / 16 : Number(m[1])) : null;
  };
  // Footer link lists and seamless ProductCard titles intentionally step down by <1px on lg
  const allow = [/Footer\.tsx$/, /ProductCard\.tsx$/, /RitualQuizWidget\.tsx$/];
  const regressions: string[] = [];
  for (const f of storefront.filter((f) => !allow.some((re) => re.test(f)))) {
    read(f).split("\n").forEach((line, i) => {
      for (const s of line.match(/"[^"]*text-[^"]*"|`[^`]*text-[^`]*`/g) ?? []) {
        const sizes: Record<string, number> = {};
        for (const raw of s.replace(/["`]/g, "").split(/\s+/)) {
          const m = raw.match(/^(?:(sm|md|lg|xl|2xl):)?(text-.+)$/);
          const rem = m ? toRem(m[2]) : null;
          if (m && rem !== null) sizes[m[1] ?? ""] = rem;
        }
        let prev: number | null = null;
        for (const bp of ORDER) {
          if (sizes[bp] === undefined) continue;
          if (prev !== null && sizes[bp] < prev) regressions.push(`${f}:${i + 1}`);
          prev = sizes[bp];
        }
      }
    });
  }
  assert.deepEqual(regressions, []);
});

test("retired palette values (#16212C, #131F2A, #2B849E) do not come back", () => {
  const files = [...listFiles("src", /\.(tsx|ts|css)$/)];
  const hits = files.filter((f) => /#(16212C|131F2A|2B849E)\b|rgba\(\s*22,\s*33,\s*44/i.test(read(f)));
  assert.deepEqual(hits, []);
});

test("storefront text is never set below the 11px micro token", () => {
  const hits: string[] = [];
  for (const f of storefront.filter((f) => !/Header\.tsx/.test(f))) {
    read(f).split("\n").forEach((line, i) => {
      // numeric counter bubbles on icons (h-4 min-w-4) are the only allowed exception
      if (/h-4 min-w-4/.test(line)) return;
      if (/(^|[\s"'`])(sm:|md:|lg:)?text-\[(9|10|10\.5)px\]/.test(line)) hits.push(`${f}:${i + 1}`);
    });
  }
  assert.deepEqual(hits, []);
});

test("useReducedMotion is only used through the hydration-safe wrapper", () => {
  const direct = tsx.filter((f) => /\buseReducedMotion\(\)/.test(read(f)));
  assert.deepEqual(direct, []);
});

test("Client Components never import server-only modules (database, auth, secrets)", () => {
  const SERVER_ONLY = [
    "prisma", "seo-config", "catalog", "journal-db", "inventory", "auth", "server-session",
    "email", "telegram", "order-automation", "outbox-processor", "media-storage", "nova-poshta",
    "checkbox", "ai-content", "low-stock-alert", "otp-rate-limit", "rate-limit", "order-token",
    "order-number",
  ];
  const re = new RegExp(`^import (?!type )[^;]*from "@/(lib/(${SERVER_ONLY.join("|")})|generated/[^"]*)";`, "m");
  const offenders = listFiles("src", /\.(ts|tsx)$/)
    .filter((f) => /^\s*["']use client["']/.test(read(f)))
    .filter((f) => re.test(read(f)));
  assert.deepEqual(offenders, [], "move shared constants/types to a client-safe module (e.g. lib/seo-shared.ts)");
});
