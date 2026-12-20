import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  MOTION_DURATION_MS,
  MOTION_DURATION_SEC,
  MOTION_EASE,
} from "../src/lib/motion";

const root = process.cwd();
const read = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");

test("Motion tokens in motion.ts match motion.css declarations", () => {
  const css = read("src/styles/motion.css");
  for (const [name, ms] of Object.entries(MOTION_DURATION_MS)) {
    assert.match(
      css,
      new RegExp(`--motion-${name}:\\s*${ms}ms;`),
      `Expected --motion-${name}: ${ms}ms in src/styles/motion.css`
    );
    const sec = MOTION_DURATION_SEC[name as keyof typeof MOTION_DURATION_SEC];
    assert.equal(Math.round(sec * 1000), ms);
  }
  assert.equal(MOTION_EASE.out.length, 4);
  assert.match(css, /scale:\s*none\s*!important;/);
  assert.match(css, /translate:\s*none\s*!important;/);
  assert.match(css, /rotate:\s*none\s*!important;/);
  assert.doesNotMatch(css, /\barticle img\b/);
});

test("ProductCard disables pointer-events on hidden desktop actions and keeps 44px mobile touch targets", () => {
  const src = read("src/components/ProductCard.tsx");
  assert.match(src, /lg:pointer-events-none/);
  assert.match(src, /lg:group-hover:pointer-events-auto/);
  assert.match(src, /lg:group-focus-within:pointer-events-auto/);
  assert.match(src, /h-\[44px\] w-\[44px\]/);
  assert.match(src, /sb-motion-img/);
  assert.match(src, /var\(--motion-showcase\)/);
  assert.match(src, /var\(--motion-slow\)/);
});

test("Infinite carousel uses dynamic visibility-based inert and respects prefersReducedMotion", () => {
  const src = read("src/components/HomeClient.tsx");
  assert.match(src, /const syncVisibleSlidesInert = \(\) =>/);
  assert.match(src, /slide\.inert = false/);
  assert.match(src, /slide\.inert = true/);
  assert.match(src, /prefersReducedMotion \|\| durationMs <= 0/);
  assert.match(src, /MOTION_DURATION_MS\.showcase/);
  assert.doesNotMatch(src, /copy !== 1/);
});

test("Roving tabs hook & tablists implement ArrowLeft/ArrowRight/Home/End and aria-controls", () => {
  const hook = read("src/hooks/useRovingTabs.ts");
  assert.match(hook, /ArrowRight/);
  assert.match(hook, /ArrowLeft/);
  assert.match(hook, /Home/);
  assert.match(hook, /End/);
  assert.match(hook, /tabIndex:\s*selected \? 0 : -1/);
  assert.match(hook, /aria-controls/);

  const home = read("src/components/HomeClient.tsx");
  assert.match(home, /useRovingTabs/);
  assert.match(home, /careTabs\.getTabProps/);
  assert.match(home, /careTabs\.panelProps/);
  assert.match(home, /activesTabs\.getTabProps/);
  assert.match(home, /activesTabs\.panelProps/);

  const catalog = read("src/components/CatalogClient.tsx");
  assert.match(catalog, /useRovingTabs/);
});

test("SlideSheet restores trigger focus deterministically via AnimatePresence onExitComplete", () => {
  const src = read("src/components/SlideSheet.tsx");
  assert.match(src, /onExitComplete=\{restoreTriggerFocus\}/);
  assert.match(src, /window\.requestAnimationFrame/);
  assert.match(src, /MOTION_DURATION_SEC\.slow/);
});

test("CreamAlchemySection toggles inert on hidden mobile finale CTAs and holds finale 92-100%", () => {
  const src = read("src/components/CreamAlchemySection.tsx");
  assert.match(src, /finaleBlockRef\.current\.inert = !isVisible/);
  assert.match(src, /if \(p >= 0\.92\) return 1;/);
});
