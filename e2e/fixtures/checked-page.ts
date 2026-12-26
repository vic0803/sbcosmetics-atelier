import { expect, type Page } from "@playwright/test";

export async function checkedPage(page: Page, path: string, lang: "uk" | "en" = "uk") {
  const response = await page.goto(path, { waitUntil: "networkidle" });
  expect(response?.status(), path).toBe(200);
  expect(new URL(page.url()).pathname).toBe(path);
  const main = page.locator("main").first();
  await expect(main).toBeVisible();
  await expect(main).toContainText(/\S/);
  await expect(page.locator("html")).toHaveAttribute("lang", lang);
  // Use a translated navigation link, independent of optional CMS promotions.
  await expect(page.locator('footer a[href="/catalog"]').first()).toHaveText(
    lang === "uk" ? /каталог/i : /catalog/i
  );
  if (path === "/dev/ui-kit") {
    await expect(main.getByRole("heading", { name: /UI Kit/i }).first()).toBeVisible();
  }
  if (path.startsWith("/journal/")) {
    await expect(main.locator("article h1").first()).toBeVisible();
  }
  await page.evaluate(() => document.fonts.ready);
}
