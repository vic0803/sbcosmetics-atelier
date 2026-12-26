import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";

const read = (filePath: string) => readFileSync(filePath, "utf8");

test("Pages deploy requires the same CI run and has no manual bypass trigger", () => {
  const ci = read(".github/workflows/ci.yml");
  const pages = read(".github/workflows/deploy-pages.yml");
  assert.match(pages, /on:\s+workflow_call:\s+permissions:/);
  assert.doesNotMatch(pages, /workflow_dispatch|push:/);
  assert.match(ci, /pages:\s+needs: \[verify-and-build, playwright-qa, visual-regression\]/);
  assert.match(ci, /if: github\.event_name == 'push' && github\.ref == 'refs\/heads\/main'/);
  assert.match(ci, /uses: \.\/\.github\/workflows\/deploy-pages\.yml/);
});

test("CI runs visual regression without ever rewriting baselines", () => {
  const ci = read(".github/workflows/ci.yml");
  const pkg = JSON.parse(read("package.json")) as { scripts: Record<string, string> };
  assert.match(ci, /npm run test:visual/);
  assert.doesNotMatch(ci, /test:visual:update|--update-snapshots/);
  assert.match(pkg.scripts["test:visual"], /--update-snapshots=none/);
});

test("Documentation baseline count and root typography contract stay in sync with code", () => {
  const pngCount = readdirSync("e2e/__screenshots__").filter((f) => f.endsWith(".png")).length;
  const countPattern = new RegExp(`\\b${pngCount}\\s+baselines\\b`);
  assert.match(read("AGENTS.md"), countPattern, `AGENTS.md must document ${pngCount} baselines`);
  assert.match(read("docs/TESTING.md"), countPattern, `docs/TESTING.md must document ${pngCount} baselines`);
  assert.match(read("docs/DESIGN_SYSTEM.md"), countPattern, `docs/DESIGN_SYSTEM.md must document ${pngCount} baselines`);

  const globalsCss = read("src/app/globals.css");
  assert.match(globalsCss, /html\s*\{[^}]*font-size:\s*100%/s, "html must stay at font-size: 100%");
  assert.doesNotMatch(globalsCss, /--text-(xs|sm|base):/, "Legacy --text-xs/sm/base overrides must not return");
});
