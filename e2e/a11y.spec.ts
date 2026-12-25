import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const A11Y_ROUTES = [
  { name: "home", path: "/" },
  { name: "catalog", path: "/catalog" },
  { name: "product", path: "/product/serum-gel" },
  { name: "checkout", path: "/checkout" },
  { name: "account", path: "/account" },
  { name: "contacts", path: "/contacts" },
  { name: "offer", path: "/offer" },
  { name: "privacy", path: "/privacy" },
  { name: "ui-kit", path: "/dev/ui-kit" },
] as const;

const A11Y_VIEWPORTS = [
  { name: "375", width: 375, height: 812 },
  { name: "768", width: 768, height: 1024 },
  { name: "1440", width: 1440, height: 900 },
  { name: "1920", width: 1920, height: 1080 },
] as const;

for (const vp of A11Y_VIEWPORTS) {
  test.describe(`a11y @${vp.name}`, () => {
    for (const route of A11Y_ROUTES) {
      test(`WCAG 2 AA (critical & serious): ${route.name} @${vp.name}`, async ({ page }) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.addInitScript(() => {
          window.localStorage.setItem("sb_cookie_consent_v1", "essential");
        });
        await page.goto(route.path, { waitUntil: "networkidle" });
        await page.evaluate(() => document.fonts.ready);

        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .exclude(".maplibregl-canvas")
          .analyze();

        // Filter out only documented DESIGN_SYSTEM.md §7 / locked Header exceptions:
        // 1) Decorative aria-hidden ordinals ("01–09" at text-ink/20)
        // 2) Locked Header.tsx marquee/cart label-content-name-mismatch
        const severe = results.violations
          .filter((v) => v.impact === "critical" || v.impact === "serious")
          .map((v) => ({
            ...v,
            nodes: v.nodes.filter((n) => {
              if (v.id === "color-contrast" && n.html.includes('aria-hidden="true"')) {
                return false;
              }
              if (
                v.id === "label-content-name-mismatch" &&
                (n.html.includes("Безкоштовна доставка") || n.html.includes('aria-label="Кошик"'))
              ) {
                return false;
              }
              return true;
            }),
          }))
          .filter((v) => v.nodes.length > 0);
        const summary = severe.map(
          (v) => `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s))`
        );

        expect(summary, `Critical/Serious WCAG violations on ${route.path} @${vp.name}`).toEqual([]);
      });
    }
  });
}
