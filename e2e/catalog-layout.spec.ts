import { expect, test, type Locator } from "@playwright/test";

async function settledHeight(card: Locator) {
  return card.evaluate(async (el) => {
    // Flush style changes before enumerating finite transitions.
    el.getBoundingClientRect();
    const transitions = el.getAnimations({ subtree: true }).filter(
      (a) => a instanceof CSSTransition && a.playState === "running"
    );
    await Promise.allSettled(transitions.map((a) => a.finished));
    return Math.round(el.getBoundingClientRect().height);
  });
}

const WIDTHS = [
  320, 375, 390, 430, 767, 768, 820, 1023, 1024, 1025, 1280, 1366, 1440, 1512, 1920, 2560, 3072,
] as const;

for (const lang of ["uk", "en"] as const) {
  for (const category of ["all", "face", "body", "hair", "sets"] as const) {
    test(`catalog geometry fits · ${lang} · ${category}`, async ({ page }) => {
      await page.addInitScript((value) => {
        window.localStorage.setItem("sb_atelier_lang", value);
        window.localStorage.setItem("sb_cookie_consent_v1", "essential");
      }, lang);
      await page.goto(`/catalog?category=${category}`, { waitUntil: "networkidle" });
      await expect(page.locator("h1").first()).toContainText(
        lang === "en" ? /Skincare Collection|Catalog/i : /каталог/i
      );
      await expect(page.locator(`#catalog-desktop-filter-tab-${category}`)).toHaveAttribute(
        "aria-selected",
        "true"
      );
      await page.evaluate(() => document.fonts.ready);

      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        const cards = page.locator("main article:visible");
        await expect(cards.first()).toBeVisible();
        await expect
          .poll(
            () =>
              cards.evaluateAll((nodes) => {
                const failures: string[] = [];
                for (const node of nodes) {
                  const card = node.getBoundingClientRect();
                  const controls = Array.from(node.querySelectorAll("button, a")).filter((c) => {
                    const cs = getComputedStyle(c);
                    const b = c.getBoundingClientRect();
                    return (
                      b.width > 0 &&
                      b.height > 0 &&
                      cs.display !== "none" &&
                      cs.visibility !== "hidden" &&
                      Number(cs.opacity) > 0
                    );
                  });

                  for (const control of controls) {
                    const box = control.getBoundingClientRect();
                    if (
                      box.bottom > card.bottom + 1 ||
                      box.top < card.top - 1 ||
                      box.left < card.left - 1 ||
                      box.right > card.right + 1
                    ) {
                      failures.push(`clip:${control.getAttribute("aria-label") ?? control.tagName}`);
                    }
                  }

                  // Verify prices do not overlap visible action buttons inside the same card
                  const priceEls = Array.from(node.querySelectorAll("span")).filter((el) => {
                    const t = el.textContent?.trim() ?? "";
                    return t.includes("₴") && el.children.length <= 1;
                  });
                  const btnEls = controls.filter((c) => c.tagName === "BUTTON");
                  for (const pEl of priceEls) {
                    const pr = pEl.getBoundingClientRect();
                    if (!pr.width || !pr.height) continue;
                    for (const bEl of btnEls) {
                      const br = bEl.getBoundingClientRect();
                      const ox = Math.min(pr.right, br.right) - Math.max(pr.left, br.left);
                      const oy = Math.min(pr.bottom, br.bottom) - Math.max(pr.top, br.top);
                      if (ox > 1 && oy > 1) {
                        failures.push(`price-overlap:${bEl.getAttribute("aria-label") ?? "btn"}`);
                      }
                    }
                  }
                }
                if (document.documentElement.scrollWidth > window.innerWidth + 1) {
                  failures.push("page-overflow");
                }
                return failures;
              }),
            { message: `Catalog geometry issue at ${width}px (${lang}/${category})` }
          )
          .toEqual([]);
      }
    });
  }
}

test("catalog exact column counts, hover/focus stability (products, sets, Coming Soon) & touch contexts", async ({
  browser,
  page,
}) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("sb_cookie_consent_v1", "essential");
  });
  await page.goto("/catalog?category=all", { waitUntil: "networkidle" });
  await expect(page).toHaveURL(/\/catalog/);
  await page.evaluate(() => document.fonts.ready);

  // 1. Exact expected column counts per container-query breakpoints
  const expectedCols: Array<[number, number]> = [
    [1280, 3],
    [1366, 3],
    [1440, 3],
    [1512, 3],
    [1920, 4],
    [2560, 4],
  ];
  for (const [width, cols] of expectedCols) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(async () =>
        page.locator("main article:visible").evaluateAll((nodes) => {
          if (!nodes.length) return 0;
          const firstTop = Math.round(nodes[0].getBoundingClientRect().top);
          return nodes.filter(
            (n) => Math.abs(Math.round(n.getBoundingClientRect().top) - firstTop) <= 4
          ).length;
        })
      )
      .toBe(cols);
  }

  // 2. Hover stability across 1280, 1440, 1920 on regular product + Coming Soon (last card)
  for (const width of [1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const cards = page.locator("main article:visible");
    for (const target of [cards.first(), cards.last()]) {
      const hBefore = Math.round((await target.boundingBox())?.height ?? 0);
      await target.hover();
      expect(Math.abs((await settledHeight(target)) - hBefore)).toBeLessThanOrEqual(1);
    }
  }

  // 3. Keyboard focus tested independently of hover (move pointer to corner first)
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.mouse.move(0, 0);
  const firstCard = page.locator("main article:visible").first();
  const hBeforeFocus = Math.round((await firstCard.boundingBox())?.height ?? 0);
  await firstCard.locator("a").first().focus();
  expect(Math.abs((await settledHeight(firstCard)) - hBeforeFocus)).toBeLessThanOrEqual(1);

  // 4. Bundle cards (/catalog?category=sets) hover stability
  await page.goto("/catalog?category=sets", { waitUntil: "networkidle" });
  const bundleCard = page.locator("main article:visible").first();
  await expect(bundleCard).toBeVisible();
  const bundleH = Math.round((await bundleCard.boundingBox())?.height ?? 0);
  await bundleCard.hover();
  expect(Math.abs((await settledHeight(bundleCard)) - bundleH)).toBeLessThanOrEqual(1);

  // 5. Real touch-enabled mobile & tablet contexts (hasTouch: true)
  for (const touchCfg of [
    { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: false },
  ]) {
    const ctx = await browser.newContext({ ...touchCfg, baseURL: new URL(page.url()).origin });
    try {
      const tp = await ctx.newPage();
      await tp.route("**/api/cart**", (route) => route.fulfill({ json: { items: [] } }));
      await tp.addInitScript(() => window.localStorage.setItem("sb_cookie_consent_v1", "essential"));
      await tp.goto("/catalog?category=sets", { waitUntil: "networkidle" });
      await expect(tp).toHaveURL(/catalog[?]category=sets$/);
      await expect(tp.getByRole("tab", { name: /Набори/ })).toHaveAttribute("aria-selected", "true");
      const add = tp.locator("main article:visible").first().getByRole("button", { name: "У кошик" });
      await expect(add).toBeVisible();
      expect(await tp.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
      await add.tap();
      await expect(tp.getByRole("dialog")).toBeVisible();
    } finally {
      await ctx.close();
    }
  }
});
