# Testing & Verification Guide — Sophie Bilynska Cosmetics

Risk-based verification keeps feedback fast without skipping coverage on high-impact changes.
Run `npm run verify:impact` first to inspect your `git diff` and print the exact required level (**L1–L4**).

---

## 1. Verification Levels (L1–L4)

| Level | Command | Typical Trigger | What Runs |
|---|---|---|---|
| **L1 — Quick** | `npm run verify:l1` | Copy fixes, docs, isolated logic/unit tests | `typecheck` + `lint` + `check:design-system` + all unit tests (~10s) |
| **L2 — Component** | `npm run verify:l2` | Single non-shared component edit | L1 + targeted Playwright responsive check |
| **L3 — Page** | `npm run verify:l3` | Page/section layout, catalog, PDP, forms, localization | L1 + `verify:ui` (14+ viewports, UA/EN, cart/checkout mock, normal motion) + `verify:a11y` (axe-core) (~45s) |
| **L4 — Full Regression** | `npm run verify:l4` | Global CSS/tokens (`src/styles/*`, `globals.css`), `src/components/ui/*`, `Header`/`Footer`/`AppShell`, releases | L3 + `test:visual` (55 baselines) + `npm run build` |

### Quick Impact Check
```bash
npm run verify:impact          # inspects working tree (or HEAD~1..HEAD if clean)
```

---

## 2. Viewport Matrix

Covered across `e2e/responsive-audit.spec.ts` (`45` tests) and `e2e/ui-audit.spec.ts` (`60+` tests):

- **Mobile:** `320×700`, `375×812`, `390×844`, `430×932`
- **Tablet & `lg` Breakpoint Boundary:** `768×1024`, `1023×768`, `1024×768`, `1025×768`
- **Laptop:** `1280×800`, `1366×768`, `1440×900`, `1512×982`
- **Desktop / Ultrawide / 4K:** `1920×1080`, `2560×1440`, `3072×1728`, `3440×1440`, `3840×2160`

---

## 3. All Verification Scripts

| Script | Purpose |
|---|---|
| `npm run verify` / `npm run verify:l1` | TypeScript + ESLint + Design System guard + 35 unit tests |
| `npm run verify:impact` | Determines required level (L1–L4) and affected routes from `git diff` |
| `npm run verify:ui` | Production storefront responsive + extended viewport + F04 + computed typography breakpoints + interactive (Cart, mocked Checkout, UA/EN, normal motion) |
| `npm run verify:ui-kit` | Development-only `/dev/ui-kit` responsive, WCAG AA & `PhoneCountryInput` keyboard suite |
| `npm run verify:a11y` | Real browser WCAG 2.2 AA scan via `@axe-core/playwright` on key routes |
| `npm run test:visual` | Pixel-by-pixel visual regression (`maxDiffPixels: 20`) against local `e2e/__screenshots__/` |
| `npm run test:visual:update` | Update local baselines ONLY after manual review of intentional UI changes |
| `npm run build` | Full Next.js 16 production build (run `rm -rf .next/cache` first if sandboxed build failed earlier) |

> **Note:** Playwright tests expect the local dev server on `http://localhost:3001` (`npm run dev`), or set `PLAYWRIGHT_BASE_URL`. Visual baselines (`e2e/__screenshots__/`) are tracked in Git so clean clones can run `npm run test:visual` without regenerating snapshots. Always run `npm run db:seed` (and wait for ISR cache revalidation if dev server was running) before capturing approved visual baselines so local snapshots match a clean CI seed. `e2e/visual.spec.ts` hides `nextjs-portal` so dev-mode compile badges never pollute diffs.
