# Definition of Ready (DoR) & Definition of Done (DoD) — Sophie Bilynska Cosmetics

Mandatory engineering contract for all contributors and AI agents (Antigravity, Claude, Gemini, Codex).
Rules here work alongside [`AGENTS.md`](../AGENTS.md), [`docs/DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md), and [`docs/TESTING.md`](./TESTING.md).

---

## 1. Definition of Ready (DoR — before writing code)

Before editing any file:
1. Check `git status` and recent commits (`git log -5 --oneline`).
2. Read [`docs/DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) for any UI task and inspect existing primitives (`src/components/ui/`, `src/components/forms/`) before creating new components.
3. Identify affected components, pages, and locked zones (`Header`, Home Hero, `CreamAlchemySection`, «Культові формули» desktop layout, `DESIGN_SYSTEM.md` §7 exceptions).
4. Determine the required verification level (**L1–L4**) up front (`npm run verify:impact` after edits confirms it automatically).
5. Agree on acceptance criteria and non-goals (never mix CSS refactors with backend/order business logic).

---

## 2. Definition of Done (DoD — before reporting completion)

### 2.1 Code Quality
- [ ] `tsc --noEmit` passes with 0 errors.
- [ ] `npm run lint` passes with 0 errors.
- [ ] No unjustified `any`, `@ts-ignore`, or stray `console.log`.
- [ ] No unused imports, dead code, or unjustified new dependencies.

### 2.2 Design System
- [ ] Uses semantic tokens only (`src/styles/{colors,typography,spacing,motion}.css`); no raw `#hex`/`rgba()` or `text-[NNpx]`/`text-xs/sm/base` in unlocked storefront files.
- [ ] UI primitives merge `className` via `cn()` (`src/lib/cn.ts`).
- [ ] New or changed standard primitives are reflected in `/dev/ui-kit`.
- [ ] `design-system.baseline.json` is never increased without explicit owner approval.
- [ ] No new unlayered CSS rules or unjustified `!important`.

### 2.3 Responsive & Layout
- [ ] Zero horizontal page overflow (`scrollWidth <= innerWidth`).
- [ ] Zero header element overlap, clipped prices, or clipped controls.
- [ ] Verified across the required viewport matrix in [`docs/TESTING.md`](./TESTING.md) (including `1023/1024/1025px` `lg` breakpoint boundaries and `3840×2160` 4K).
- [ ] Touch targets ≥ 24×24 px everywhere (≥ 44×44 px for primary mobile controls); no hover-only core actions.

### 2.4 Accessibility, Localization & Forms
- [ ] Visible `:focus-visible` ring (`--sb-focus-ring`) on all interactive controls; modals/drawers close on `Escape` and restore focus.
- [ ] Contrast ≥ 4.5:1 for normal text (≥ 3:1 for large text); placeholders use `--sb-text-placeholder`.
- [ ] Both `"uk"` and `"en"` strings and `aria-label`s are localized with zero language mixing.
- [ ] Forms validate client + server, preserve input on error, show inline `role="alert"` errors, protect against double submit, and never fake success without server confirmation.
- [ ] E2E tests mock order/Nova Poshta APIs — never create real orders, invoices, or payments.

---

## 3. Hard Prohibitions

- Never mark a check `PASS` without actually running it.
- Never silence failures by adding exceptions, raising `design-system.baseline.json`, or running `npm run test:visual:update` without explicit diff review.
- Never substitute real browser checks with regex string checks when UI behavior is in scope.
- Never modify approved locked zones (`Header`, Hero, `CreamAlchemySection`, `/admin`, root `html font-size`) without an explicit user request.

---

## 4. Mandatory Agent Completion Report

Every agent must end non-trivial tasks with a concise status table using ONLY these statuses:
- `PASS` — executed and passed
- `FAIL` — executed and failed
- `REVIEW REQUIRED` — intentional visual/design diff awaiting human approval
- `NOT RUN` — not executed (explain why)
- `N/A` — not applicable to this change
- `BLOCKED` — cannot run in current environment (state exact blocker)

```markdown
| Check | Status | Notes |
|---|---|---|
| Task | <short name> | |
| Verification level | L1 / L2 / L3 / L4 | confirmed by `npm run verify:impact` |
| Files changed | <N> | |
| TypeScript / ESLint / Design System / Unit | PASS | `npm run verify` |
| Responsive & UI Audit | PASS / NOT RUN / N/A | `npm run verify:ui` |
| Accessibility (axe-core) | PASS / NOT RUN / N/A | `npm run verify:a11y` |
| Visual regression | PASS / REVIEW REQUIRED / NOT RUN | `npm run test:visual` |
| Production build | PASS / NOT RUN / N/A | `npm run build` |
| Final status | DONE / PARTIALLY DONE / BLOCKED | |
```
