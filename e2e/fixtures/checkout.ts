import { expect, type Page } from "@playwright/test";

export const SEEDED_CART = [
  { kind: "product", id: "serum-gel", variantIndex: 0, qty: 1 },
] as const;

/**
 * Prepares a deterministic, populated cart and mocks backend checkout/delivery
 * APIs so `/checkout` renders its real order form without redirecting to `/catalog`
 * and without ever creating real orders or Nova Poshta invoices.
 */
export async function prepareSeededCheckout(page: Page, lang: "uk" | "en" = "uk") {
  await page.route("**/api/orders**", (route) =>
    route.fulfill({
      status: 400,
      contentType: "application/json",
      body: JSON.stringify({ error: "mocked-in-test" }),
    })
  );
  await page.route("**/api/nova-poshta**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [] }),
    })
  );
  await page.route("**/api/cart**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: SEEDED_CART, promoCode: null }),
    })
  );

  await page.addInitScript(
    ({ cart, locale }) => {
      window.localStorage.clear();
      window.localStorage.setItem("sb_cookie_consent_v1", "essential");
      window.localStorage.setItem("sb_atelier_lang", locale);
      window.localStorage.setItem("sb_atelier_cart", JSON.stringify(cart));
    },
    { cart: SEEDED_CART, locale: lang }
  );
}

/**
 * Asserts `/checkout` actually stayed on `/checkout` (no unexpected redirect to
 * `/catalog`) and rendered its order form + submit button.
 */
export async function assertCheckoutFormLoaded(page: Page) {
  await expect(page).toHaveURL(/\/checkout(\?|$)/);
  const form = page.locator("main form").filter({ has: page.locator("#chk-first-name") });
  await expect(form).toBeVisible();
  for (const id of ["chk-first-name", "chk-last-name", "chk-phone", "chk-email"]) {
    await expect(form.locator(`#${id}`)).toBeVisible();
  }
  const submitBtn = form.locator('button[type="submit"]').first();
  await expect(submitBtn).toBeVisible();
}
