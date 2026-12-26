## Summary
<!-- 1-3 bullet points describing what changed and why -->

## Scope & Locked Zones
- [ ] Does not modify locked zones (`Header.tsx`, Home Hero, `CreamAlchemySection.tsx`, desktop «Культові формули» carousel, `/admin`) without explicit owner approval
- [ ] Does not increase `design-system.baseline.json` counts
- [ ] Does not auto-update visual baselines without manual diff review

## Verification (DoD)
| Check | Status | Notes |
|---|---|---|
| Verification level (`npm run verify:impact`) | L1 / L2 / L3 / L4 | |
| `npm run verify` (TS, ESLint, DS, Unit) | PASS / NOT RUN | |
| `npm run verify:ui` + `verify:ui-kit` | PASS / NOT RUN / N/A | |
| `npm run verify:a11y` | PASS / NOT RUN / N/A | |
| `npm run test:visual` | PASS / REVIEW REQUIRED / N/A | |
| `npm run build` | PASS / NOT RUN / N/A | |
| GitHub Actions `CI Quality Gate` | PASS / PENDING | Link: |
