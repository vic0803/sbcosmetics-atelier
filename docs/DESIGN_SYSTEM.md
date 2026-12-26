# Sophie Bilynska — Storefront Design System

Single reference for anyone (people or AI agents) building or changing storefront UI.
Short mandatory rules live in [`AGENTS.md`](../AGENTS.md); this file explains every token, where to use it,
and which deviations are intentional.

The system has three layers:

1. **Code** — tokens and primitives in `src/styles/*.css`, `src/app/globals.css`, `src/lib/motion.ts`, `src/components/ui/`.
2. **Contract** — `AGENTS.md` (rules) + this document (reference and allowed exceptions).
3. **Automatic control** — `npm run check:design-system` (baseline guard) and `tests/design-system.test.ts` (zero-tolerance rules).

Live preview of all primitives & tokens: **`/dev/ui-kit`** (noindex) — covers buttons (light/dark), sizes & states, `ButtonLink`, `IconButton`, `Badge`, all 15 `sb-*` typography roles, colour swatches, corner radius tokens, and form controls (`FormField`, `PhoneCountryInput`).

Scope: the public storefront (`src/app`, `src/components`). The admin back office (`/admin`, `src/components/admin`)
still uses its own legacy palette and is excluded from the checks.

---

## 1. Layout and containers

| Token / class | Value | Use for |
|---|---|---|
| `.sb-container` | `width: min(100% − 2 × gutter, 1680px)`, centred | Every page section's content column |
| `.sb-container-reading` | `width: min(100% − 2 × gutter, 780px)`, centred | Long-form legal & editorial reading columns (`/offer`, `/privacy`) |
| `--sb-z-*` | `header 50 · bar 60 · drawer 70 · modal 80 · popover 90 · toast 100` | Standardized stacking layers (`src/styles/spacing.css`) |
| `--content-max` | `1680px` | Max content width (reached at ≥1920 px viewports) |
| `--page-gutter` | `clamp(16px, 7vw − 8px, 120px)` | Side gutters (18 px @375, 93 px @1440, 120 px @1920+) |
| `.sb-page-top` | header height + `clamp(24px, …, 48px)` | First section of inner pages |
| `.sb-page-top-breadcrumb` | header height + `clamp(16px, …, 24px)` | First section when it starts with breadcrumbs (product page) |
| `--sb-header-height` | 32 px announcement + 64 px nav (68 px ≥1024) | Anything that must clear the fixed header |

Rules:

- Use `sb-container` alone. Do **not** add `max-w-*`, `mx-*`, `px-*` or `w-*` on the same element — nest a `<div>` if a narrower column is needed.
- Narrow reading columns go **inside** `sb-container`: e.g. `<div class="sb-container"><div class="max-w-3xl">…`.
- Breakpoints: Tailwind defaults `sm 640 · md 768 · lg 1024 · xl 1280 · 2xl 1536`, plus `min-[1440px]` (legacy desktop editorial alignment). Do not invent new pixel breakpoints.
- Root font size: `html { font-size: 100%; }` (16 px default, respecting user browser preferences). `sb-*` typography tokens are calibrated in `px + vw` so text stays decoupled from `rem` spacing utilities.

## 2. Typography

Font: **Futura PT** only (`src/fonts/futura-pt-*.otf`, CSS variable `--font-futura`; both `font-sans` and `font-display` map to it).

All classes live in `src/styles/typography.css` inside `@layer components`, so a Tailwind utility on the same element
overrides them. Use a token **or** a utility for a property, never both on one element.

| Class | Size @375 / @1440 / @2560 | Line height | Use for |
|---|---|---|---|
| `sb-page-title` | 35 / 59 / 72 px | 1.02 | The H1 of every inner page (catalog, journal, atelier, quiz, contacts, article) |
| `sb-section-title-large` | 34 / 55 / 72 px | 0.98 | Hero-scale section headings on the home page |
| `sb-section-title` | 32 / 49 / 64 px | 1.04 | Standard section H2 |
| `sb-section-title-compact` | 30 / 43 / 54 px | 1.08 | Secondary H2, dark bands, footer CTA |
| `sb-subsection-title` | 24 / 30 / 36 px | 1.15 | H3 / cabinet screen titles |
| `sb-card-title` | 22 / 25 / 28 px | 1.18 | Product and article card titles |
| `sb-product-price` | 18 / 21 / 24 px | 1.2 | Prices |
| `sb-lead` | 18 / 20 / 22 px | 1.5 | Intro paragraph under a title |
| `sb-body` | 16 / 18 / 20 px | 1.55 | Body copy |
| `sb-body-secondary` | 15 / 16 / 18 px | 1.5 | Card descriptions, secondary copy |
| `sb-eyebrow` / `eyebrow` | 13 / 15 / 17 px, 600, 0.16em, uppercase | 1.25 | Kicker above headings |
| `sb-label` | 14 / 15 / 16 px | 1.35 | Form labels, footer column titles |
| `sb-button-text` | 14 / 15 / 16 px | 1.2 | Button text outside `ui/Button` |
| `sb-meta` | 12 / 13 / 14 px | 1.35 | Dates, counters, breadcrumbs, captions |
| `sb-micro` | 11 / 12 / 13 px | 1.3 | Badges, legal fine print — the smallest allowed size |

- Need a token size but different line height? Use the size variable directly: `text-(length:--sb-font-meta) leading-tight`.
  Variables: `--sb-font-page-title`, `--sb-font-section-title[-large|-compact]`, `--sb-font-subsection-title`,
  `--sb-font-card-title`, `--sb-font-product-price`, `--sb-font-lead`, `--sb-font-body`, `--sb-font-secondary`,
  `--sb-font-eyebrow`, `--sb-font-label`, `--sb-font-button`, `--sb-font-meta`, `--sb-font-micro`.
- No new `text-[NNpx]`, `text-[N.Nrem]` or `text-[clamp(…)]`.
- No legacy Tailwind text scale (`text-xs`..`text-9xl`) in storefront components (`tailwind-text-scale: 0/0` enforced by `check:design-system`; use `sb-*` classes or `text-(length:--sb-font-*)`).
- Font size must never get smaller at a larger breakpoint (enforced statically by `tests/design-system.test.ts` and dynamically via computed styles in `e2e/typography-breakpoints.spec.ts`).
- Nothing below 11 px (`sb-micro`). Only exception: numeric counter bubbles over icons (`h-4 min-w-4`).

## 3. Spacing and vertical rhythm

Defined in `src/styles/spacing.css` (`@layer components`).

| Class / variable | @375 / @1440 / @2560 | Use for |
|---|---|---|
| `sb-section-compact` | 24 / 36 / 48 px top + bottom | Trust bars, thin strips |
| `sb-section-standard` | 48 / 86 / 96 px | Regular content sections, dark bands on product page |
| `sb-section-editorial` | 64 / 101 / 120 px | Large editorial chapters (Atelier, Journal, home) |
| `sb-section-divider` | margin + padding `clamp(40px, …, 64px)` | Section separated by a rule inside the same background |
| `--sb-heading-gap` | 12 → 20 px | Eyebrow → heading |
| `--sb-description-gap` | 16 → 24 px | Heading → description |
| `--sb-action-gap` | 24 → 40 px | Description → CTA row |
| `--sb-grid-gap` | 16 → 32 px | Card grids |
| `--sb-radius-button` | `4px` | Tactile CTA & icon buttons (`.btn-tactile`, layered in `@layer components` so `rounded-*` utilities win) |
| `--sb-radius-input` | `0px` | Inputs & boxed form controls (`rounded-(--sb-radius-input)`) |
| `--sb-radius-card` | `0px` | Cards (`rounded-(--sb-radius-card)`) |
| `--sb-radius-badge` | `0px` | Badges (`rounded-(--sb-radius-badge)`) |
| `--sb-radius-pill` | `9999px` | Pill controls (`rounded-(--sb-radius-pill)` / `rounded-full`) |

Use the variables as `mt-[var(--sb-heading-gap)]`, `gap-[var(--sb-grid-gap)]`. Avoid new one-off `py-[..]`/`mt-[..]` values for section rhythm.

## 4. Colour

Source of truth: `src/styles/colors.css` (`--sb-*`), exposed to Tailwind in `globals.css` `@theme`.

| Tailwind name | Token | Hex | Use for |
|---|---|---|---|
| `ink`, `espresso` | `--sb-navy` | `#0F1922` | Primary text, dark sections, primary buttons, dark packshot backgrounds |
| `ink-soft` | `--sb-navy-soft` | `#243445` | Secondary text on light |
| `muted` | `--sb-slate` | `#5B656E` | Tertiary text, captions (5.8:1 on canvas) |
| `parchment` | `--sb-porcelain` | `#FDFCFB` | Default page canvas |
| `paper` | `--sb-paper` | `#F4EFE9` | Warm alternate sections, `<html>` background |
| `ivory` | `--sb-ivory` | `#F5F2EB` | Trust bar, light sections |
| `surface` / `pearl` | `--sb-white` | `#FFFFFF` | Cards, inputs / text on dark |
| `surface-soft` | `--sb-sand` | `#EAE3DA` | Image placeholders |
| `line`, `line-strong`, `parchment-line` | `--sb-line*` | `#DFD7CD`, `#C6BCB0`, `#ECEAE6` | Borders and rules |
| `aqua` | `--sb-aqua-light` | `#7CCBE0` | Accent on dark surfaces, hover highlight |
| `aqua-dark` | `--sb-aqua-dark` | `#24738B` | Accent text/links on light (5.25:1) |
| `accent`, `accent-soft` | `--accent` | aqua-dark on light, aqua on dark | Theme-aware accent — prefer this over `aqua`/`aqua-dark` |
| `sage` | `--sb-sage` | `#3F5246` | Success / free-shipping reached |
| `danger`, `danger-hover`, `danger-bg` | `--sb-danger*` | `#B91C1C` … | Errors |

Semantic variables (switch automatically inside `[data-theme="dark"]`, `.bg-ink`, `.bg-espresso`):
`--sb-text-primary`, `--sb-text-secondary`, `--sb-text-muted`, `--sb-text-accent`, `--sb-text-placeholder`,
`--sb-bg-canvas`, `--sb-border-control`, `--sb-focus-ring`.

- Mark dark sections with `data-theme="dark"` so text, accent and focus-ring tokens flip together.
- Opacity modifiers on tokens are fine (`text-ink/70`, `bg-ink/95`); raw `#hex`, `rgb()`, `rgba()` are not.
- Image overlays: `sb-overlay-image-top`, `sb-overlay-product-default|hover|seamless`; text/icon shadows: `sb-shadow-text-on-image`, `sb-shadow-text-soft`, `sb-drop-shadow-icon`.
- Elevation shadows (`src/styles/colors.css`): `--sb-shadow-card`, `--sb-shadow-card-hover`, `--sb-shadow-card-dark`, `--sb-shadow-bar`, `--sb-shadow-sheet`, `--sb-shadow-popover` (use via `shadow-(--sb-shadow-*)`).
- Contrast: body text ≥ 4.5:1, large text (≥24 px or ≥18.66 px bold) ≥ 3:1. Values in `colors.css` comments are verified.
- Retired values that must not come back: `#16212C`, `#131F2A`, `#2B849E`, `rgba(22,33,44,…)`.

## 5. Motion

Tokens in `src/styles/motion.css` mirrored in `src/lib/motion.ts` (a test keeps them in sync).

| Token | ms | Typical use |
|---|---|---|
| `--motion-instant` / `MOTION_DURATION_MS.instant` | 100 | Press feedback |
| `fast` | 160 | Colour/opacity hover |
| `normal` | 240 | Default UI transition |
| `medium` | 320 | Drawer content, tabs |
| `slow` | 450 | Sheets, image hover zoom |
| `showcase` | 520 | Carousel slide |
| `cinematic` | 800 | Large reveals |

Easings: `--ease-standard` `(0.4,0,0.2,1)`, `--ease-out` `(0.22,1,0.36,1)` (brand default), `--ease-in`.

- Reduced motion: read the preference only through `useSafeReducedMotion()` (`src/hooks/useSafeReducedMotion.ts`).
  Motion's `useReducedMotion()` differs between server and first client render and causes hydration errors.
- Every animation must keep content readable and controls usable with `prefers-reduced-motion: reduce`.

## 6. UI primitives (`src/components/ui/`, import from `@/components/ui`)

| Component | Variants | Sizes | Notes |
|---|---|---|---|
| `Button` | `primary`, `secondary`, `accent`, `inverse`, `ghost`, `link`, `danger` | `sm`, `md`, `lg`, `xl` | `iconLeft` / `iconRight`, loading state. `getButtonClasses()` for non-button elements |
| `ButtonLink` | same as `Button` | same | `next/link` with button styling |
| `IconButton` | `ghost`, `subtle`, `outline`, `solid`, `accent`, `inverse` | `sm`, `md`, `lg`, `featured` | Always pass `aria-label` |
| `Badge` | `hit`, `new`, `accent`, `comingSoon`, `preorder`, `unavailable`, `dark`, `subtle`, `outline`, `success`, `danger` | `sm`, `md` | Product and status badges |
| `PhoneCountryInput` | — | — | UA-first international phone field with full keyboard navigation & focus restore |
| `TextInput` / `TextArea` (`src/components/ui/TextControl`) | `boxed`, `underline` | — | Shared storefront form text/email/tel/date/textarea primitives |
| `FormField` (`src/components/forms`) | — | — | Wires label, `aria-invalid`, `aria-describedby` for error/hint |

Shared rules:

- **Class merging:** all UI primitives (`Button`, `ButtonLink`, `IconButton`, `Badge`, `PhoneCountryInput`) merge caller `className` via `cn()` from `src/lib/cn.ts` (`tailwind-merge` extended with `sb-*` typography and section groups), so caller overrides like `hidden lg:flex` or `rounded-full` always win over internal defaults.
- Corners: token-driven via `--sb-radius-*` (`.btn-tactile` sets `var(--sb-radius-button)` inside `@layer components`, inputs/cards/badges are 0 px). No `rounded-lg`/`rounded-xl` on storefront controls; pills only via `rounded-full` where already used.
- Hover accent is aqua; focus is the global `:focus-visible` ring (`--sb-focus-ring`). Never remove it with `outline-none` / `focus:outline-none` without a `focus-visible:` replacement.
- Touch targets ≥ 24 × 24 px everywhere, ≥ 44 × 44 px for primary mobile controls.
- Accessible name must contain the visible text (`aria-label="Ще: відкрити навігацію"` for a button showing «Ще»).
- All `aria-label`s are localized (`lang === "uk" ? … : …` or `t()`).
- Images: `assetPath()` from `src/lib/assets.ts`; meaningful `alt`; `loading="lazy"` below the fold.
- Responsive images: every bundled `<img>` gets `srcSet={imageSrcSet(src)}` and a `sizes` that matches its
  rendered width (`src/lib/responsive-image.ts`, presets in `IMAGE_SIZES`). Variants are generated by
  `npm run images` (runs automatically on install / dev / build) into `public/_img/` (WebP; JPEG for
  `*-dark.jpg` packshots and `*-poster.jpg` video posters so flat backgrounds stay within 1/255 of `#0F1922`
  and the first video frame). Video posters use `imageVariant(src, minWidth)`. `npm test` fails if an
  `<img>` has `srcSet` without `sizes`.

## 7. Allowed exceptions (do not "fix" these)

| Exception | Why |
|---|---|
| `Header.tsx` and the home Hero (`SilkVeilHero`, hero section in `HomeClient`) | Full-width, separately art-directed. Out of scope for refactors; includes the `eyebrow text-[12px]` override in the hero |
| `CreamAlchemySection` and `.cream-*` classes in `globals.css` (unlayered) | Typography and layout tuned to the scroll-scrubbed video |
| «Ікони краси» / «Культові формули» showcase | Custom outlined heading sizes; 2/3/4 cards by width + desktop arrows is the approved layout |
| Cabinet `max-w-[960px]`, journal article `max-w-[1040px]`, quiz `max-w-[1480px]` (inside `sb-container`) | Intentionally narrow reading/form columns |
| `#F6F0E9`, `#F5F2EB` literals on the home page | Studio backgrounds matched to specific photos/videos |
| `src/lib/email.ts` inline hex | Email clients ignore CSS variables |
| Nova Poshta map markers (`NovaPoshtaMapModal`) inline styles with `var(--sb-*)` and `rgba()` shadows | DOM nodes are created by MapLibre, not React |
| Decorative ordinals «01–09» at `text-ink/20` (home trust bar, journal list) | Decorative, `aria-hidden`. Lighthouse flags contrast (97 instead of 100) — accepted design choice |
| Counter bubbles `h-4 min-w-4 text-[10px]` (cart / wishlist badges) | Numeric indicator over an icon |
| Google logo colours in `AuthPanel` | Brand guidelines of Google |
| `src/components/Price.tsx` (`text-[max(0.82em,12px)]`) | Proportional currency glyph (`₴`) relative to parent price font size with 12 px floor (1 `font-size-literal`) |
| `src/app/layout.tsx` (`#0f1922`) | HTML `<meta name="theme-color">` cannot use CSS variables (1 `color-literal`) |
| Admin back office | Own legacy palette (`#12100E`, `#B58E58`, …); migrate separately |

### Baseline Exception Inventory (44 total in `design-system.baseline.json`)
- **`tailwind-text-scale: 0`** — zero legacy Tailwind `text-xs..9xl` usages in storefront.
- **`container-override: 0`** — zero `.sb-container` overrides.
- **`font-size-literal: 34`** — `CreamAlchemySection.tsx` (13, locked scroll-video), `Header.tsx` (6, locked), `HomeClient.tsx` (14, locked Hero & «Культові формули»), `Price.tsx` (1, `max(0.82em,12px)`).
- **`color-literal: 9`** — `layout.tsx` (1, `<meta theme-color>`), `HomeClient.tsx` (5, locked Hero/dark band `rgba()` gradients), `NovaPoshtaMapModal.tsx` (3, MapLibre DOM markers).
- **`token-conflict: 1`** — `HomeClient.tsx:1044` (`eyebrow ... text-[12px]` in locked Hero).

Everything that deviates is frozen in `design-system.baseline.json`. The baseline should only go **down**.

## 8. Automatic control

```bash
npm run check:design-system             # fails on any NEW violation vs the baseline
npm run check:design-system -- --list   # show every current violation with file:line
npm run check:design-system -- --update # after removing violations: lock the lower counts in
npm run verify                          # typecheck + lint + design-system check + all unit tests
npm run verify:ui                       # Playwright responsive + UI audit across viewports & interactive flows
npm run test:visual                     # Playwright visual regression (55 baselines: 9 pages + header × 5 breakpoints + 5 extended EN/320/1280/1366/2560)
npm run test:visual:update              # update local visual baselines ONLY after manual diff review
```

### AI-agent governance rules

- Read this document before editing storefront UI and check `src/components/ui/` + `src/components/forms/` before creating new components.
- Always merge primitive `className` props through `cn()` (`src/lib/cn.ts`).
- Update `/dev/ui-kit` whenever a standard primitive or token changes.
- Never raise `design-system.baseline.json` counts without explicit approval, and never run `test:visual:update` automatically to hide a visual diff.

Rules checked per storefront `.tsx` file (counts compared with the baseline):

| Rule id | Catches |
|---|---|
| `tailwind-text-scale` | legacy Tailwind `text-xs`..`text-9xl` (use `sb-*` classes or `text-(length:--sb-font-*)`) |
| `font-size-literal` | `text-[NNpx]`, `text-[N.Nrem]`, `text-[clamp(…)]` … (tokens via `text-(length:--sb-font-*)` are fine) |
| `color-literal` | `#hex`, `rgb()/rgba()/hsl()/oklch()` outside the allow-list above |
| `container-override` | `sb-container` together with `max-w-*`, `mx-*`, `px-*`, `w-*` (single- and multi-line templates) |
| `token-conflict` | an `sb-*` token and a utility that set the same property on one element (single- and multi-line templates) |

Zero-tolerance rules in `tests/design-system.test.ts` and `tests/ui-primitives.test.ts` (`npm test`): tokens stay layered,
no reverse font scaling, no retired colours, nothing below 11 px, no direct `useReducedMotion()`, UI primitives use `cn()`,
and `.btn-tactile` radius stays token-driven and layered.

Adding a deliberate new exception: document it in section 7 first, then run `--update` and commit both files together.
