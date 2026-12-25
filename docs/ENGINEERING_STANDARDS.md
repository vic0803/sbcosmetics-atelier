# Engineering Standards & AI Governance — Sophie Bilynska Cosmetics

Single source of truth for engineering discipline, test quality, and self-review.
Works alongside [`AGENTS.md`](../AGENTS.md), [`docs/DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md), [`docs/DEFINITION_OF_DONE.md`](./DEFINITION_OF_DONE.md), [`docs/TESTING.md`](./TESTING.md), and [`docs/TECH_DEBT.md`](./TECH_DEBT.md).

---

## 1. Impact Analysis & Root Cause First
- **Shared component = shared impact:** never assume a 1-file edit is local. Grep all call sites, routes, locales, and responsive breakpoints before editing.
- **Root Cause First:** reproduce → identify root cause → grep the repo for identical patterns (e.g. `behavior: "smooth"`, raw `rgba()`, `focus:outline-none`) → fix systematically within scope and log out-of-scope siblings in [`docs/TECH_DEBT.md`](./TECH_DEBT.md).
- **Search Before Create:** check `src/components/ui/`, `src/components/forms/`, `src/styles/`, `src/lib/` before introducing any new abstraction.

## 2. Test Quality — Zero False Positives
- **Verify the real destination:** every E2E test must assert actual URL (`expect(page).toHaveURL(...)`), absence of unexpected redirect, and presence of a unique target element (e.g. checkout form + submit button) before running assertions.
- **No silent skips:** never guard an assertion with `if (await el.isVisible())`. Always assert `await expect(el).toBeVisible(); await expect(el).toBeEnabled();`.
- **State & Touch coverage:** test default, hover (independently from keyboard focus), focus-visible, open dropdowns/modals, error states, reduced motion, and touch-enabled contexts (`hasTouch: true`) — not just viewport resizes.
- **Exact expectations:** assert exact column counts where layout contracts exist (`1280–1512→3`, `1920–2560→4`) and poll for DOM stabilization instead of arbitrary `waitForTimeout`.

## 3. Visual Regression & Accessibility Integrity
- **Visual baselines:** never auto-run `test:visual:update` to silence failures, never relax thresholds, and never commit identical snapshots for distinct routes (e.g. `/checkout` redirecting to `/catalog`).
- **Narrow A11y exceptions:** never exclude broad attributes (`aria-hidden="true"`) or entire rule classes. Every allowlist entry must bind a specific rule ID + exact element signature + documented justification in `docs/DESIGN_SYSTEM.md` §7 or `docs/TECH_DEBT.md`, and report excluded counts.

## 4. Mandatory Self-Review & Honest Reporting
Before reporting completion:
1. Run `git diff --check` and inspect `git diff --stat` for accidental edits or leftover debug code.
2. Try to break your own change (empty state, narrow mobile `320px`, long Ukrainian text, keyboard-only navigation, reduced motion).
3. Report strictly with `PASS` / `FAIL` / `REVIEW REQUIRED` / `NOT RUN` / `N/A` / `BLOCKED`. Never claim "everything verified" if any check was skipped or failed.
