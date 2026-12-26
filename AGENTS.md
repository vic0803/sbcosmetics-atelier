# Sophie Bilynska Cosmetics — Atelier Storefront (`sbcosmetics-atelier`)

## Stack
- Next.js 16.5 App Router (Turbopack) + React 19 + TypeScript 6 (`strict: true`) + Tailwind CSS v4 + Lucide icons + Motion 15.
- Font: licensed local **Futura PT** only (`src/fonts/futura-pt-*.otf`, variable `--font-futura`).
- Backend: Prisma 7 (`prisma-client` generator → `src/generated/prisma`, import from `@/generated/prisma/client`; driver adapter `@prisma/adapter-pg` in `src/lib/prisma.ts`) + PostgreSQL 16 (Docker locally), Better Auth.
- Client Components must not import server modules (`@/lib/prisma`, `seo-config`, `catalog`, …); shared constants live in client-safe files such as `src/lib/seo-shared.ts` (enforced by `npm test`).

## Brand
- **Brand spelling:** always **Sophie Bilynska** (`@sb.cosm`, Lviv, Ukraine).
- **Localization:** BCP 47 `"uk"` (default) and `"en"`. Every visible string and `aria-label` exists in both.
- **Contacts:** `+380 (63) 179-06-42`, `sb.cosm@gmail.com`, Lviv, Ukraine, `Пн–Пт 9:00–21:00 · Сб 10:00–16:00 · Нд 10:00–14:00`.
- **Auth:** email one-time code + Google OAuth, then required email onboarding before order/tracking access.
- **Asset paths:** always `assetPath()` from `src/lib/assets.ts`.

## Design system — mandatory rules
Full reference and the list of allowed exceptions: [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md). Read it before creating a page or component.

Do:
- Read [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md) before any UI change and check existing primitives (`src/components/ui/`, `src/components/forms/`) before creating new ones.
- Merge caller `className` in UI primitives via `cn()` from `src/lib/cn.ts` (`tailwind-merge` with `sb-*` groups).
- Wrap section content in `.sb-container` (nothing else on that element; nest a div for narrower columns).
- Text sizes only via `sb-*` classes from `src/styles/typography.css` (or `text-(length:--sb-font-*)`).
- Section rhythm via `sb-section-compact | standard | editorial`, page top via `sb-page-top[-breadcrumb]`, radii via `--sb-radius-*`, elevation shadows via `--sb-shadow-*`.
- Colours only via tokens: `ink`, `ink-soft`, `muted`, `parchment`, `paper`, `ivory`, `surface`, `pearl`, `line*`, `accent`, `aqua`, `aqua-dark`, `sage`, `danger*`. Dark sections get `data-theme="dark"`.
- Buttons, icon buttons and badges via `@/components/ui` (`Button`, `ButtonLink`, `IconButton`, `Badge`, `PhoneCountryInput`); form fields via `FormField`.
- Update `/dev/ui-kit` (`src/components/dev/UiKitClient.tsx`) whenever a standard UI primitive or token changes.
- Motion durations/easings from `src/styles/motion.css` / `src/lib/motion.ts`; reduced motion via `useSafeReducedMotion()`.
- Touch targets ≥ 24 px (≥ 44 px for primary mobile controls); keep the global `:focus-visible` ring.

Don't:
- No new parallel typography scales (`text-xs`..`text-9xl`), no new `text-[NNpx]` / `text-[clamp(…)]`, no raw `#hex` / `rgba()` without documented justification, no `max-w-* / mx-* / px-*` next to `sb-container`.
- No `sb-*` token together with a utility that sets the same property (e.g. `sb-body leading-relaxed`).
- No font size that shrinks at a larger breakpoint; nothing below 11 px.
- Never increase `design-system.baseline.json` counts without explicit approval, and never overwrite Playwright visual baselines (`test:visual:update`) automatically to silence a diff.
- Don't touch Header, the home Hero, `CreamAlchemySection` or the «Культові формули» carousel layout without an explicit request.
- Don't "fix" the exceptions listed in `docs/DESIGN_SYSTEM.md` §7.

## Verification & Definition of Done (DoR / DoD)
Full workflow, engineering standards, security checklist, AI collaboration protocol, and tech debt register: [`docs/DEFINITION_OF_DONE.md`](docs/DEFINITION_OF_DONE.md), [`docs/TESTING.md`](docs/TESTING.md), [`docs/ENGINEERING_STANDARDS.md`](docs/ENGINEERING_STANDARDS.md), [`docs/SECURITY_AND_RELEASE.md`](docs/SECURITY_AND_RELEASE.md), [`docs/AI_WORKFLOW.md`](docs/AI_WORKFLOW.md), and [`docs/TECH_DEBT.md`](docs/TECH_DEBT.md).

## Commit & Branch Hygiene
- Use Conventional Commits (`feat`, `fix`, `refactor`, `test`, `ci`, `docs`) and keep `1 logical concern = 1 atomic commit` (do not mix UI refactors, DB migrations, and CI changes in one commit).
- Always run `git diff --check` before committing and never push without explicit user authorization when requested.

```bash
npm run verify:impact # inspects git diff -> prints required level (L1–L4) & affected routes
npm run verify:l1     # L1 Quick: typecheck + lint + check:design-system + unit tests (~10s)
npm run verify:l2     # L2 Component: L1 + responsive Playwright check
npm run verify:l3     # L3 Page: L1 + verify:ui (17 viewports, UA/EN, flows) + verify:a11y (axe-core)
npm run verify:l4     # L4 Full Regression: L3 + test:visual (55 baselines) + npm run build
```
- **Risk-based rule:** run the level reported by `verify:impact` (never run L4 for a typo; always run L4 for `src/styles/*`, `globals.css`, `src/components/ui/*`, `Header`/`Footer`/`AppShell`).
- **Honest reporting:** end non-trivial tasks with the DoD status table (`PASS` / `FAIL` / `REVIEW REQUIRED` / `NOT RUN` / `N/A` / `BLOCKED`). Never claim a check passed without running it.
- `check:design-system` blocks any new violation versus `design-system.baseline.json`. The baseline may only go down (`npm run check:design-system -- --update` after removing violations).

## Remote Verification Rule

A successful local verification does not establish successful remote verification.

After every authorized push:
1. Identify the exact pushed commit SHA.
2. Inspect all GitHub Actions runs for that SHA.
3. Wait until all required workflows complete.
4. Inspect failed job logs and artifacts.
5. Report workflow URLs and actual conclusions.
6. Never report `DONE` while required workflows are queued, running, failed, cancelled or skipped.
7. Never treat successful deployment as proof of successful quality verification.

If remote verification cannot be performed, report `REMOTE VERIFICATION BLOCKED`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
