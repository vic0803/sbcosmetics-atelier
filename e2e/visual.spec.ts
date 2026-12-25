import { expect, test, type Page } from "@playwright/test";
import { assertCheckoutFormLoaded, prepareSeededCheckout } from "./fixtures/checkout";

/** Key storefront routes covered by visual regression. */
const PAGES = [
  { name: "home", path: "/" },
  { name: "catalog", path: "/catalog" },
  { name: "product", path: "/product/serum-gel" },
  { name: "checkout", path: "/checkout" },
  { name: "account", path: "/account" },
  { name: "contacts", path: "/contacts" },
  { name: "atelier", path: "/atelier" },
  { name: "journal", path: "/journal" },
  { name: "ui-kit", path: "/dev/ui-kit" },
] as const;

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
  await page.addStyleTag({
    content: ".fixed.top-0.origin-left.bg-accent { visibility: hidden !important; }",
  });
  await page.evaluate(() => document.fonts.ready);
  // Trigger lazy images / whileInView sections, then return to top.
  await page.evaluate(async () => {
    const step = window.innerHeight;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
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
