import { expect, test } from "@playwright/test";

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

test("catalog hover & focus keep row height stable and report column counts", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("sb_cookie_consent_v1", "essential");
  });
  await page.goto("/catalog?category=all", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  // Check column counts across laptop/desktop/4K widths
  for (const width of [1280, 1366, 1440, 1512, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    const info = await page.locator("main article:visible").evaluateAll((nodes) => {
      if (!nodes.length) return { cols: 0, cardWidth: 0 };
      const firstTop = Math.round(nodes[0].getBoundingClientRect().top);
      const firstRow = nodes.filter(
        (n) => Math.abs(Math.round(n.getBoundingClientRect().top) - firstTop) <= 4
      );
      return {
        cols: firstRow.length,
        cardWidth: Math.round(nodes[0].getBoundingClientRect().width),
      };
    });
    expect(info.cols, `columns at ${width}px`).toBeGreaterThanOrEqual(3);
    expect(info.cardWidth, `card width at ${width}px`).toBeGreaterThanOrEqual(240);
  }

  // Hover and keyboard focus must not shift row height
  await page.setViewportSize({ width: 1440, height: 900 });
  const firstCard = page.locator("main article:visible").first();
  const hBefore = Math.round((await firstCard.boundingBox())?.height ?? 0);
  await firstCard.hover();
  await page.waitForTimeout(200);
  const hAfterHover = Math.round((await firstCard.boundingBox())?.height ?? 0);
  expect(Math.abs(hAfterHover - hBefore)).toBeLessThanOrEqual(1);

  const firstLink = firstCard.locator("a").first();
  await firstLink.focus();
  await page.waitForTimeout(100);
  const hAfterFocus = Math.round((await firstCard.boundingBox())?.height ?? 0);
  expect(Math.abs(hAfterFocus - hBefore)).toBeLessThanOrEqual(1);
});
