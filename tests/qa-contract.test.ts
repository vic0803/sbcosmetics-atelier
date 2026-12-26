import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
