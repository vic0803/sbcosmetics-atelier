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

for (const route of A11Y_ROUTES) {
  test(`a11y WCAG 2 AA (critical): ${route.name} (${route.path})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(route.path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .exclude(".maplibregl-canvas")
      .analyze();

    const critical = results.violations.filter((v) => v.impact === "critical");
    const summary = critical.map(
      (v) => `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s))`
    );

    expect(summary, `Critical WCAG violations on ${route.path}`).toEqual([]);
  });
}
