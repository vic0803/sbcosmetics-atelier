import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Development-only QA suite for `/dev/ui-kit`.
 *
 * `/dev/ui-kit` intentionally returns `notFound()` when `NODE_ENV !== "development"`
 * (`src/app/dev/ui-kit/page.tsx`). Keep all UI Kit assertions isolated here so
 * production storefront suites can run against `next start` without exposing `/dev/ui-kit`.
 */

const VIEWPORTS = [
  { name: "375", width: 375, height: 812 },
  { name: "768", width: 768, height: 1024 },
  { name: "1024", width: 1024, height: 768 },
  { name: "1440", width: 1440, height: 900 },
  { name: "1920", width: 1920, height: 1080 },
] as const;

for (const vp of VIEWPORTS) {
  test(`dev ui-kit responsive @${vp.name} — HTTP 200, no overflow or runtime errors`, async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.addInitScript(() => {
      window.localStorage.clear();
      window.localStorage.setItem("sb_cookie_consent_v1", "essential");
    });

    const resp = await page.goto("/dev/ui-kit", { waitUntil: "networkidle" });
    expect(resp?.status(), "/dev/ui-kit must return HTTP 200 in development").toBe(200);
    await expect(page).toHaveURL(/\/dev\/ui-kit$/);
    await expect(page.locator("main h1")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(pageErrors).toEqual([]);
    expect(overflow).toBeLessThanOrEqual(1);
  });
}

test("dev ui-kit WCAG 2 AA + PhoneCountryInput keyboard & focus return", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => {
    window.localStorage.setItem("sb_cookie_consent_v1", "essential");
  });

  const resp = await page.goto("/dev/ui-kit", { waitUntil: "networkidle" });
  expect(resp?.status()).toBe(200);
  await expect(page).toHaveURL(/\/dev\/ui-kit$/);
  await page.evaluate(() => document.fonts.ready);

  const scan = await new AxeBuilder({ page })
    .include("main")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  const severe = scan.violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious"
  );
  expect(severe, "UI Kit WCAG violations").toEqual([]);

  const trigger = page.getByRole("button", { name: /Код країни \+380/i }).first();
  await trigger.scrollIntoViewIfNeeded();
  await expect(trigger).toBeVisible();
  await trigger.click();

  const listbox = page.getByRole("listbox").first();
  await expect(listbox).toBeVisible();
  const options = listbox.getByRole("option");
  expect(await options.count()).toBeGreaterThan(5);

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
