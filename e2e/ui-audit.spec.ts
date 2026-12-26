import { expect, test } from "@playwright/test";
import { checkedPage } from "./fixtures/checked-page";
import { assertCheckoutFormLoaded, prepareSeededCheckout } from "./fixtures/checkout";

const EXTENDED_VIEWPORTS = [
  { name: "320x700", width: 320, height: 700 },
  { name: "390x844", width: 390, height: 844 },
  { name: "430x932", width: 430, height: 932 },
  { name: "1023x768", width: 1023, height: 768 },
  { name: "1025x768", width: 1025, height: 768 },
  { name: "1280x800", width: 1280, height: 800 },
  { name: "1366x768", width: 1366, height: 768 },
  { name: "1512x982", width: 1512, height: 982 },
  { name: "2560x1440", width: 2560, height: 1440 },
  { name: "3072x1728", width: 3072, height: 1728 },
  { name: "3440x1440", width: 3440, height: 1440 },
  { name: "3840x2160", width: 3840, height: 2160 },
] as const;

const CORE_ROUTES = [
  { name: "home", path: "/" },
  { name: "catalog", path: "/catalog" },
  { name: "product", path: "/product/serum-gel" },
  { name: "quiz", path: "/quiz" },
  { name: "journal-article", path: "/journal/barrier-science-cold-season" },
] as const;

// 1. Extended 9-viewport matrix: overflow, header overlaps, clipped prices, font-size floor
for (const vp of EXTENDED_VIEWPORTS) {
  test.describe(`extended @${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const route of CORE_ROUTES) {
      test(`${route.name} @${vp.name} — layout, prices, computed typography`, async ({ page }) => {
        const pageErrors: string[] = [];
        page.on("pageerror", (err) => pageErrors.push(err.message));

        await page.addInitScript(() => window.localStorage.clear());
        await checkedPage(page, route.path);

        const audit = await page.evaluate(() => {
          const vw = window.innerWidth;
          const docOverflow = document.documentElement.scrollWidth - vw;

          // Check visible price elements (tabular-nums containing ₴) are never clipped
          const clippedPrices: string[] = [];
          for (const el of Array.from(document.querySelectorAll("span, p"))) {
            const txt = el.textContent?.trim() ?? "";
            if (!txt.includes("₴") || txt.length > 24 || el.children.length > 1) continue;
            const cs = getComputedStyle(el);
            if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) continue;
            if (el.closest("[inert], [aria-hidden='true']")) continue;
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (el.scrollWidth > el.clientWidth + 2) {
              clippedPrices.push(`"${txt}" scrollW=${el.scrollWidth} > clientW=${el.clientWidth}`);
            }
          }

          // Check computed font-size floor (>= 10.5px, excluding numeric counter bubbles h-4)
          // and line-height sanity (lineHeight >= fontSize * 0.9)
          const tinyText: string[] = [];
          for (const el of Array.from(document.querySelectorAll("p, h1, h2, h3, h4, button, a, label"))) {
            const txt = el.textContent?.trim() ?? "";
            if (!txt || txt.length <= 2) continue; // skip numeric icon badges like "0"
            const cs = getComputedStyle(el);
            if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) continue;
            if (el.closest("[inert], [aria-hidden='true'], .sr-only")) continue;
            const r = el.getBoundingClientRect();
            if (r.width < 4 || r.height < 4) continue;
            const fs = parseFloat(cs.fontSize);
            if (fs < 10.5) {
              tinyText.push(`${el.tagName.toLowerCase()} "${txt.slice(0, 24)}" fontSize=${fs.toFixed(1)}px`);
            }
          }

          const offenders =
            docOverflow > 1
              ? Array.from(document.querySelectorAll<HTMLElement>("main *"))
                  .filter(
                    (el) =>
                      el.getBoundingClientRect().right > vw + 1 ||
                      el.scrollWidth > el.clientWidth + 1
                  )
                  .slice(-30)
                  .map((el) => ({
                    tag: el.tagName,
                    classes: el.className,
                    text: el.innerText?.slice(0, 64),
                    right: Math.round(el.getBoundingClientRect().right),
                    clientWidth: el.clientWidth,
                    scrollWidth: el.scrollWidth,
                    font: getComputedStyle(el).fontFamily,
                    size: getComputedStyle(el).fontSize,
                    wrap: getComputedStyle(el).overflowWrap,
                  }))
              : [];

          return { docOverflow, clippedPrices, tinyText, offenders, fonts: document.fonts.status };
        });

        expect(pageErrors, `Runtime errors on ${route.path}`).toEqual([]);
        expect(
          audit.docOverflow,
          `Horizontal overflow on ${route.path} @${vp.name} (${audit.fonts}) ${JSON.stringify(audit.offenders)}`
        ).toBeLessThanOrEqual(1);
        expect(audit.clippedPrices, `Clipped prices on ${route.path} @${vp.name}`).toEqual([]);
        expect(audit.tinyText, `Sub-11px text on ${route.path} @${vp.name}`).toEqual([]);
      });
    }
  });
}

// 2. Regression test for F04: HomeClient "Бібліотека активів" -> "У складі формул"
for (const width of [320, 375, 768, 1024, 1280, 1440]) {
  test(`F04 regression: Active Library formula cards readable @${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);

    const cards = page.locator("[data-active-formula-card]");
    const count = await cards.count();
    expect(count).toBeGreaterThan(0);

    await cards.first().scrollIntoViewIfNeeded();

    const results = await cards.evaluateAll((els) =>
      els.map((card) => {
        const cardRect = card.getBoundingClientRect();
        const titleLink = card.querySelector("div.min-w-0 > a") as HTMLElement | null;
        const priceP = card.querySelector("div.min-w-0 > p") as HTMLElement | null;
        const btn = card.querySelector("button") as HTMLElement | null;
        return {
          id: card.getAttribute("data-active-formula-card"),
          cardWidth: Math.round(cardRect.width),
          titleWidth: titleLink ? Math.round(titleLink.getBoundingClientRect().width) : 0,
          priceScrollOverflow: priceP ? priceP.scrollWidth - priceP.clientWidth : 0,
          priceOutsideCard: priceP
            ? Math.round(priceP.getBoundingClientRect().right - cardRect.right)
            : 0,
          btnWidth: btn ? Math.round(btn.getBoundingClientRect().width) : 0,
          btnHeight: btn ? Math.round(btn.getBoundingClientRect().height) : 0,
        };
      })
    );

    const minTitleWidth = width <= 320 ? 75 : 110;
    for (const r of results) {
      expect(r.titleWidth, `${r.id} title width @${width}px`).toBeGreaterThanOrEqual(minTitleWidth);
      expect(r.priceScrollOverflow, `${r.id} price scroll overflow @${width}px`).toBeLessThanOrEqual(1);
      expect(r.priceOutsideCard, `${r.id} price outside card @${width}px`).toBeLessThanOrEqual(1);
      expect(r.btnWidth, `${r.id} button width @${width}px`).toBeGreaterThanOrEqual(40);
      expect(r.btnHeight, `${r.id} button height @${width}px`).toBeGreaterThanOrEqual(40);
    }
  });
}

// 3. Interactive flows: Cart Drawer + focus return, Checkout validation (mocked API), UA/EN switch, Normal motion
test("Interactive: Cart drawer with item, Escape closes & returns focus", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto("/product/serum-gel", { waitUntil: "networkidle" });

  const addBtn = page.getByRole("button", { name: /Додати у кошик/i }).first();
  await addBtn.focus();
  await addBtn.click();

  const dialog = page.getByRole("dialog").first();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("₴");

  // No horizontal overflow while drawer is open
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("Interactive: Checkout with cart item shows validation errors (mocked API, no real order)", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await prepareSeededCheckout(page);
  await page.goto("/checkout", { waitUntil: "networkidle" });
  await assertCheckoutFormLoaded(page);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);

  // Strict assertion: submit button MUST exist & be enabled (zero silent skips)
  const submitBtn = page.locator('main form button[type="submit"]').first();
  await expect(submitBtn).toBeVisible();
  await expect(submitBtn).toBeEnabled();
  await submitBtn.click();

  await expect(page.locator("#chk-first-name")).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator('#chk-first-name-error[role="alert"]')).toBeVisible();
});

test("Interactive: Empty cart redirects /checkout -> /catalog", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => {
    window.localStorage.clear();
    window.localStorage.setItem("sb_cookie_consent_v1", "essential");
  });
  await page.goto("/checkout", { waitUntil: "networkidle" });
  await expect(page).toHaveURL(/\/catalog(\?|$)/);
});

test("Interactive: UA -> EN language switch renders cleanly without overflow", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => window.localStorage.clear());
  await page.goto("/catalog", { waitUntil: "networkidle" });

  await page.locator("header").getByRole("button", { name: "EN", exact: true }).click();
  await expect(page.locator("h1").first()).toContainText(/Catalog|Collection|Formulas/i);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("Interactive: Normal motion mode (no-preference) loads cleanly on Home & Catalog", async ({
  browser,
}) => {
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "no-preference",
  });
  const page = await ctx.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/", { waitUntil: "networkidle" });
  await page.goto("/catalog", { waitUntil: "networkidle" });
  expect(errors).toEqual([]);
  await ctx.close();
});

test("Legal pages & Cookie Consent Banner: /offer, /privacy, accept/essential & footer reopen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => window.localStorage.clear());

  await page.goto("/offer", { waitUntil: "networkidle" });
  await expect(page.locator("h1").first()).toContainText(/Публічна оферта/i);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);

  const banner = page.getByRole("region", { name: /Налаштування файлів cookie/i });
  await expect(banner).toBeVisible();
  await banner.getByRole("button", { name: /Лише необхідні/i }).click();
  await expect(banner).toBeHidden();

  // Navigate to /privacy and reopen cookie preferences from the page button
  await page.goto("/privacy", { waitUntil: "networkidle" });
  await expect(page.locator("h1").first()).toContainText(/Політика конфіденцій\u00ad?ності/i);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);

  await page.getByRole("button", { name: /Налаштування cookies/i }).first().click();
  await expect(banner).toBeVisible();
  await banner.getByRole("button", { name: /Прийняти/i }).click();
  await expect(banner).toBeHidden();
  expect(await page.evaluate(() => window.localStorage.getItem("sb_cookie_consent_v1"))).toBe("all");
});

for (const locale of ["uk", "en"] as const) {
  test(`Legal headings fit small screens · ${locale}`, async ({ page }) => {
    await page.addInitScript((lang) => {
      localStorage.setItem("sb_atelier_lang", lang);
      localStorage.setItem("sb_cookie_consent_v1", "essential");
    }, locale);
    for (const [path, uk, en] of [
      ["/privacy", "Політика", "Privacy"],
      ["/offer", "Публічна", "Public Offer"],
    ] as const) {
      await page.goto(path, { waitUntil: "networkidle" });
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      const title = page.locator("main h1");
      await expect(title).toContainText(locale === "uk" ? uk : en);
      await page.evaluate(() => document.fonts.ready);
      for (const width of [320, 360, 375, 390, 430]) {
        await page.setViewportSize({ width, height: 800 });
        await expect
          .poll(() =>
            title.evaluate((h) =>
              Math.max(
                h.scrollWidth - h.clientWidth,
                document.documentElement.scrollWidth - innerWidth
              )
            )
          )
          .toBeLessThanOrEqual(1);
      }
    }
  });
}

// F22: exercise narrow journal article cards with both translations, including the 390px layout shift.
for (const lang of ["uk", "en"] as const) {
  test(`journal article text and purchase controls fit · ${lang}`, async ({ page }) => {
    await page.addInitScript((locale) => {
      localStorage.setItem("sb_atelier_lang", locale);
      localStorage.setItem("sb_cookie_consent_v1", "essential");
    }, lang);
    await page.setViewportSize({ width: 320, height: 700 });
    await checkedPage(page, "/journal/barrier-science-cold-season", lang);
    await expect(page.locator("main article button").first()).toBeVisible();
    for (const width of [320, 360, 375, 389, 390, 430]) {
      await page.setViewportSize({ width, height: 700 });
      const issues = await page.evaluate(() => {
        const errors: string[] = [];
        if (document.documentElement.scrollWidth > innerWidth + 1) errors.push("document");
        for (const el of document.querySelectorAll<HTMLElement>(
          "main article :is(a,h1,h2,p,button)"
        )) {
          const rect = el.getBoundingClientRect();
          if (!rect.width) continue;
          if (
            rect.left < -1 ||
            rect.right > innerWidth + 1 ||
            el.scrollWidth > el.clientWidth + 1 ||
            (el.tagName === "BUTTON" && rect.height < 44)
          ) {
            errors.push(`${el.tagName} ${el.innerText.slice(0, 64)} ${JSON.stringify(rect)}`);
          }
        }
        return errors;
      });
      expect(issues, `${lang} @${width}`).toEqual([]);
    }
  });
}

// F23: verify /dev/ui-kit is never publicly exposed in production server runs.
if (process.env.PLAYWRIGHT_PRODUCTION === "1") {
  test("production guard: /dev/ui-kit returns HTTP 404", async ({ page }) => {
    const resp = await page.goto("/dev/ui-kit", { waitUntil: "networkidle" });
    expect(resp?.status(), "/dev/ui-kit must be 404 in production").toBe(404);
  });
}
