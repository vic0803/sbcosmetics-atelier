# Sophie Bilynska Cosmetics — Atelier Storefront (`sbcosmetics-atelier`)

## Stack
- Next.js 15 App Router + React 19 + TypeScript (`strict: true`) + Tailwind CSS v4 + Lucide icons + Motion.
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
- Wrap section content in `.sb-container` (nothing else on that element; nest a div for narrower columns).
- Text sizes only via `sb-*` classes from `src/styles/typography.css` (or `text-(length:--sb-font-*)`).
- Section rhythm via `sb-section-compact | standard | editorial`, page top via `sb-page-top[-breadcrumb]`.
- Colours only via tokens: `ink`, `ink-soft`, `muted`, `parchment`, `paper`, `ivory`, `surface`, `pearl`, `line*`, `accent`, `aqua`, `aqua-dark`, `sage`, `danger*`. Dark sections get `data-theme="dark"`.
- Buttons, icon buttons and badges via `@/components/ui` (`Button`, `ButtonLink`, `IconButton`, `Badge`); form fields via `FormField`.
- Motion durations/easings from `src/styles/motion.css` / `src/lib/motion.ts`; reduced motion via `useSafeReducedMotion()`.
- Touch targets ≥ 24 px (≥ 44 px for primary mobile controls); keep the global `:focus-visible` ring.

Don't:
- No new `text-[NNpx]` / `text-[clamp(…)]`, no raw `#hex` / `rgba()` in components, no `max-w-* / mx-* / px-*` next to `sb-container`.
- No `sb-*` token together with a utility that sets the same property (e.g. `sb-body leading-relaxed`).
- No font size that shrinks at a larger breakpoint; nothing below 11 px.
- Don't touch Header, the home Hero, `CreamAlchemySection` or the «Культові формули» carousel layout without an explicit request.
- Don't "fix" the exceptions listed in `docs/DESIGN_SYSTEM.md` §7.

## Verification
```bash
npm run verify        # typecheck + lint + check:design-system + all tests
npm run build         # Next 16: dev writes to .next/dev, so build can run while dev is up
```
`check:design-system` blocks any new violation versus `design-system.baseline.json`. The baseline may only go down
(`npm run check:design-system -- --update` after removing violations).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
