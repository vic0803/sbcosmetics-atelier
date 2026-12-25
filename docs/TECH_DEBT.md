# Technical Debt Register — Sophie Bilynska Cosmetics

Tracked, deliberate technical debt separated from approved design exceptions (`docs/DESIGN_SYSTEM.md` §7).

| ID | Priority | Component / File | Root Cause & Evidence | Impact | Proposed Solution | Risk | Status |
|---|---|---|---|---|---|---|---|
| **TD-01 (F05)** | High | `src/app/globals.css:38-69` | Legacy `--text-xs/sm/base` overrides + responsive `html` font-size (`16.5→17.5→18px`, ~9.1% rem delta across breakpoints) coexist with `sb-*` px+vw tokens | Rem utilities (`p-*`, `gap-*`, `h-*`) scale with breakpoints independently of `sb-*` | Dedicated migration PR: finish migrating remaining `text-lg..5xl`, lock `html { font-size: 16px }`, review all 50 visual diffs | High | Deferred (by agreement) |
| **TD-02** | Medium | `src/components/Header.tsx` | Locked Header announcement marquee & desktop Cart button trigger axe `label-content-name-mismatch` (`Кошик 0` vs `aria-label="Кошик"`) | Minor screen-reader / voice-control label mismatch; excluded narrowly in `e2e/a11y.spec.ts` | Align `aria-label` to include visible text when Header lock is lifted | Low | Blocked (locked zone) |
| **TD-03** | Medium | `CheckoutClient`, `AccountPageClient`, `AuthPanel`, `ReleaseNewsletterSheet` | ~25 native `<input>` fields predate `src/components/ui/TextControl.tsx` (`TextInput`/`TextArea`) | Styling changes to inputs must be repeated across forms | Migrate incrementally to `TextInput` during Stage 7.2 (Forms UX) | Medium | Open |
| **TD-04** | High (Pre-launch) | `ContactModal.tsx`, `ReleaseNewsletterSheet.tsx` | `ContactModal` opens `mailto:` draft; `ReleaseNewsletterSheet` persists in `localStorage` without server endpoint | No server-side CRM lead / newsletter persistence yet | Add `/api/contact` & `/api/newsletter` endpoints with rate-limiting & Prisma storage | Medium | Open (Stage 7.2) |
| **TD-05** | Medium | `.github/workflows/` | `deploy-pages.yml` only runs on `push` to `main` and strips `/api`, `/admin`, `/orders` for static GitHub Pages | PRs do not automatically run full-stack `npm run build` + `verify:ui` + `verify:a11y` | Add `.github/workflows/ci.yml` quality gate on PRs once approved | Low | Proposed |
