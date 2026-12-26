import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { assertCheckoutFormLoaded, prepareSeededCheckout } from "./fixtures/checkout";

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

/**
 * Narrow, explicitly documented allowlist (see docs/DESIGN_SYSTEM.md §7 & docs/TECH_DEBT.md):
 * Each entry binds a specific axe rule + exact DOM signature so unrelated regressions
 * can NEVER be silently hidden.
 */
function isDocumentedA11yException(ruleId: string, html: string): boolean {
  // 1) Decorative ordinals "01–09" at text-ink/20 on HomeClient (DESIGN_SYSTEM.md §7)
  if (
    ruleId === "color-contrast" &&
    html.includes('aria-hidden="true"') &&
    html.includes("text-ink/20") &&
    />\s*0[1-9]\s*</.test(html)
  ) {
    return true;
  }
  // 2) Locked Header.tsx marquee link & desktop cart button (label-content-name-mismatch)
  if (
    ruleId === "label-content-name-mismatch" &&
    (html.includes('aria-label="Безкоштовна доставка') || html.includes('aria-label="Кошик"'))
  ) {
    return true;
  }
  return false;
}

for (const vp of A11Y_VIEWPORTS) {
  test.describe(`a11y @${vp.name}`, () => {
    for (const route of A11Y_ROUTES) {
      test(`WCAG 2 AA (critical & serious): ${route.name} @${vp.name}`, async ({
        page,
      }, testInfo) => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        if (route.path === "/checkout") {
          await prepareSeededCheckout(page);
        } else {
          await page.addInitScript(() => {
            window.localStorage.setItem("sb_cookie_consent_v1", "essential");
          });
        }
        await page.goto(route.path, { waitUntil: "networkidle" });
        if (route.path === "/checkout") {
          await assertCheckoutFormLoaded(page);
        } else {
          await expect(page).toHaveURL(new RegExp(`${route.path === "/" ? "/$" : route.path}`));
        }
        await page.evaluate(() => document.fonts.ready);

        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .exclude(".maplibregl-canvas")
          .analyze();

        let excludedCount = 0;
        const severe = results.violations
          .filter((v) => v.impact === "critical" || v.impact === "serious")
          .map((v) => ({
            ...v,
            nodes: v.nodes.filter((n) => {
              if (isDocumentedA11yException(v.id, n.html)) {
                excludedCount += 1;
                return false;
              }
              return true;
            }),
          }))
          .filter((v) => v.nodes.length > 0);

        if (excludedCount > 0) {
          testInfo.annotations.push({
            type: "a11y-excluded",
            description: `${excludedCount} documented exception node(s) on ${route.path} @${vp.name}`,
          });
        }

        const summary = severe.map(
          (v) => `[${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} node(s))`
        );

        expect(summary, `Critical/Serious WCAG violations on ${route.path} @${vp.name}`).toEqual([]);
      });
    }
  });
}

// F11: Interactive open-state accessibility & keyboard test for PhoneCountryInput
test("a11y & keyboard interactive: PhoneCountryInput open dropdown, search, Escape focus return", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => {
    window.localStorage.setItem("sb_cookie_consent_v1", "essential");
  });
  await page.goto("/dev/ui-kit", { waitUntil: "networkidle" });
  await expect(page).toHaveURL(/\/dev\/ui-kit$/);

  const trigger = page.getByRole("button", { name: /Код країни \+380/i }).first();
  await trigger.scrollIntoViewIfNeeded();
  await expect(trigger).toBeVisible();
  await trigger.click();

  // Dropdown opens with listbox and accessible search input
  const listbox = page.getByRole("listbox").first();
  await expect(listbox).toBeVisible();
  const options = listbox.getByRole("option");
  expect(await options.count()).toBeGreaterThan(5);

  // Run axe-core while dropdown is OPEN
  const openScan = await new AxeBuilder({ page })
    .include('[role="listbox"]')
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const severeOpen = openScan.violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious"
  );
  expect(severeOpen, "Open PhoneCountryInput listbox WCAG violations").toEqual([]);

  const search = page.getByRole("textbox", { name: "Пошук країни або коду" });
  await expect(search).toBeFocused();
  await search.press("ArrowDown");
  await expect(options.first()).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(search).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(listbox).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.press("Enter");
  await search.fill("+48");
  await expect(options).toHaveCount(1);
  await search.press("ArrowDown");
  await expect(options.first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(listbox).toBeHidden();
  await expect(page.getByRole("button", { name: "Код країни +48", exact: true })).toBeFocused();
});
