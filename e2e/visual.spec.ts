import { expect, test, type Page } from "@playwright/test";
import { assertCheckoutFormLoaded, prepareSeededCheckout } from "./fixtures/checkout";

/** Key storefront routes covered by visual regression (dev-only /dev/ui-kit skipped in production mode). */
const ALL_PAGES = [
  { name: "home", path: "/", devOnly: false },
  { name: "catalog", path: "/catalog", devOnly: false },
  { name: "product", path: "/product/serum-gel", devOnly: false },
  { name: "checkout", path: "/checkout", devOnly: false },
  { name: "account", path: "/account", devOnly: false },
  { name: "contacts", path: "/contacts", devOnly: false },
  { name: "atelier", path: "/atelier", devOnly: false },
  { name: "journal", path: "/journal", devOnly: false },
  { name: "ui-kit", path: "/dev/ui-kit", devOnly: true },
] as const;

const PAGES =
  process.env.PLAYWRIGHT_PRODUCTION === "1"
    ? ALL_PAGES.filter((p) => !p.devOnly)
    : ALL_PAGES;

/** Breakpoints: mobile, tablet, lg, desktop, wide. */
const VIEWPORTS = [
  { name: "375", width: 375, height: 812 },
  { name: "768", width: 768, height: 1024 },
  { name: "1024", width: 1024, height: 768 },
  { name: "1440", width: 1440, height: 900 },
  { name: "1920", width: 1920, height: 1080 },
] as const;

async function settle(page: Page) {
  // ScrollProgressBar is spring-driven and may still be settling after scroll-to-top.
  // Also hide Next.js dev-mode floating indicator (`nextjs-portal`) so cold compiles never pollute visual diffs.
  await page.addStyleTag({
    content:
      ".fixed.top-0.origin-left.bg-accent { visibility: hidden !important; } nextjs-portal { display: none !important; }",
  });
  await page.evaluate(() => document.fonts.ready);
  // Trigger lazy images / whileInView sections in half-viewport steps so no observer is skipped, then return to top.
  await page.evaluate(async () => {
    const step = Math.max(300, Math.floor(window.innerHeight * 0.5));
    for (let y = 0; y <= document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    const imgs = Array.from(document.querySelectorAll("img"));
    await Promise.allSettled(imgs.map((img) => img.decode?.().catch(() => {})));
    window.scrollTo(0, 0);
  });
  await page.waitForLoadState("networkidle");
  // Scroll-direction UI (mobile bottom bar, sticky header) needs to finish re-appearing.
  await page.waitForTimeout(1200);
}

for (const vp of VIEWPORTS) {
  test.describe(`@${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const p of PAGES) {
      test(`${p.name} ${vp.name}`, async ({ page }) => {
        if (p.path === "/checkout") {
          await prepareSeededCheckout(page);
        } else {
          await page.addInitScript(() => {
            // Deterministic UI: no persisted cart / overlays; dismiss cookie banner for baseline captures.
            window.localStorage.clear();
            window.localStorage.setItem("sb_cookie_consent_v1", "essential");
          });
        }
        await page.goto(p.path, { waitUntil: "networkidle" });
        if (p.path === "/checkout") {
          await assertCheckoutFormLoaded(page);
        } else {
          await expect(page).toHaveURL(new RegExp(`${p.path === "/" ? "/$" : p.path}`));
        }
        await settle(page);
        await expect(page).toHaveScreenshot(`${p.name}-${vp.name}.png`, {
          fullPage: true,
          // Live map tiles and video frames are non-deterministic.
          mask: [page.locator(".maplibregl-canvas, video")],
        });
      });
    }

    test(`header ${vp.name}`, async ({ page }) => {
      await page.goto("/catalog", { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("header").first()).toHaveScreenshot(
        `header-${vp.name}.png`
      );
    });
  });
}

/**
 * Extended visual regression matrix:
 * - EN locale on key landing, commerce & legal routes
 * - Narrow mobile (320px), laptop (1280px, 1366px), and ultrawide (2560px)
 */
const EXTENDED_CASES = [
  { name: "home-en-1440", path: "/", width: 1440, height: 900, lang: "en" as const },
  { name: "catalog-en-1280", path: "/catalog", width: 1280, height: 800, lang: "en" as const },
  { name: "privacy-uk-320", path: "/privacy", width: 320, height: 700, lang: "uk" as const },
  { name: "catalog-uk-1366", path: "/catalog", width: 1366, height: 768, lang: "uk" as const },
  { name: "catalog-uk-2560", path: "/catalog", width: 2560, height: 1440, lang: "uk" as const },
] as const;

test.describe("extended visual coverage (EN, 320, 1280, 1366, 2560)", () => {
  for (const c of EXTENDED_CASES) {
    test(c.name, async ({ page }) => {
      await page.setViewportSize({ width: c.width, height: c.height });
      await page.addInitScript((locale) => {
        window.localStorage.clear();
        window.localStorage.setItem("sb_cookie_consent_v1", "essential");
        window.localStorage.setItem("sb_atelier_lang", locale);
      }, c.lang);
      await page.goto(c.path, { waitUntil: "networkidle" });
      await expect(page).toHaveURL(new RegExp(`${c.path === "/" ? "/$" : c.path}`));
      await settle(page);
      await expect(page).toHaveScreenshot(`${c.name}.png`, {
        fullPage: true,
        mask: [page.locator(".maplibregl-canvas, video")],
      });
    });
  }
});
