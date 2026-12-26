import { expect, test, type Page } from "@playwright/test";

/**
 * Computed Typography Breakpoint Regression Guard (F12).
 *
 * Verifies real browser-computed `fontSize` across every Tailwind & custom
 * breakpoint boundary (`639/640`, `767/768`, `1023/1024`, `1279/1280`,
 * `1439/1440`, `1535/1536`) and across multiple viewport heights
 * (`720, 768, 900, 1080, 1440`) in both `uk` and `en`:
 *  - No visible text element in `<main>` shrinks when viewport width increases.
 *  - No visible text element drops below 11px (`--sb-font-micro` floor).
 *  - Zero horizontal document overflow across every tested pair.
 */

const BREAKPOINT_PAIRS: ReadonlyArray<readonly [number, number]> = [
  [639, 640],
  [767, 768],
  [1023, 1024],
  [1279, 1280],
  [1439, 1440],
  [1535, 1536],
];

const HOME_HEIGHTS = [720, 768, 900, 1080, 1440] as const;

const INNER_ROUTES = [
  { name: "catalog", path: "/catalog" },
  { name: "product", path: "/product/serum-gel" },
  { name: "atelier", path: "/atelier" },
  { name: "journal", path: "/journal" },
  { name: "contacts", path: "/contacts" },
  { name: "offer", path: "/offer" },
  { name: "privacy", path: "/privacy" },
  { name: "ui-kit", path: "/dev/ui-kit" },
] as const;

async function snapshotTextMetrics(page: Page) {
  return page.evaluate(() => {
    const main = document.querySelector("main");
    if (!main) return { overflow: 0, items: [] as Array<{ id: number; text: string; size: number }> };

    const els = Array.from(
      main.querySelectorAll<HTMLElement>("h1, h2, h3, h4, p, span, a, button, blockquote, label")
    );
    const items: Array<{ id: number; text: string; size: number }> = [];

    els.forEach((el, idx) => {
      // Only measure elements that directly own visible text nodes (not wrapper containers)
      const directText = Array.from(el.childNodes)
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent?.trim() ?? "")
        .join(" ")
        .trim();
      if (!directText) return;

      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (
        cs.display === "none" ||
        cs.visibility === "hidden" ||
        r.width < 1 ||
        r.height < 1
      ) {
        return;
      }

      // Exclude tiny numeric counter badges over icons (documented §7 exception)
      if (/^\d{1,2}$/.test(directText) && r.width <= 24 && r.height <= 24) return;

      const size = Number(parseFloat(cs.fontSize).toFixed(2));
      items.push({ id: idx, text: directText.slice(0, 36), size });
    });

    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      items,
    };
  });
}

for (const lang of ["uk", "en"] as const) {
  test(`home computed typography never shrinks across breakpoints & heights (720-1440) · ${lang}`, async ({
    page,
  }) => {
    await page.addInitScript((locale) => {
      window.localStorage.clear();
      window.localStorage.setItem("sb_cookie_consent_v1", "essential");
      window.localStorage.setItem("sb_atelier_lang", locale);
    }, lang);

    await page.setViewportSize({ width: 1023, height: 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);

    const violations: string[] = [];

    for (const height of HOME_HEIGHTS) {
      for (const [wBefore, wAfter] of BREAKPOINT_PAIRS) {
        await page.setViewportSize({ width: wBefore, height });
        const before = await snapshotTextMetrics(page);
        if (before.overflow > 1) {
          violations.push(`overflow @${wBefore}x${height}: +${before.overflow}px`);
        }
        const beforeMap = new Map(before.items.map((item) => [item.id, item]));

        await page.setViewportSize({ width: wAfter, height });
        const after = await snapshotTextMetrics(page);
        if (after.overflow > 1) {
          violations.push(`overflow @${wAfter}x${height}: +${after.overflow}px`);
        }

        for (const item of after.items) {
          if (item.size < 10.95) {
            violations.push(`sub-11px @${wAfter}x${height}: "${item.text}" = ${item.size}px`);
          }
          const prev = beforeMap.get(item.id);
          if (prev && item.size < prev.size - 0.5) {
            violations.push(
              `shrink ${wBefore}->${wAfter} (h=${height}): "${item.text}" ${prev.size}px -> ${item.size}px`
            );
          }
        }
      }
    }

    expect(violations, `Typography regressions on / (${lang})`).toEqual([]);
  });
}

for (const lang of ["uk", "en"] as const) {
  test(`inner routes computed typography never shrinks across breakpoints · ${lang}`, async ({
    page,
  }) => {
    await page.addInitScript((locale) => {
      window.localStorage.clear();
      window.localStorage.setItem("sb_cookie_consent_v1", "essential");
      window.localStorage.setItem("sb_atelier_lang", locale);
    }, lang);

    const violations: string[] = [];

    for (const route of INNER_ROUTES) {
      await page.setViewportSize({ width: 1023, height: 900 });
      await page.goto(route.path, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);

      for (const [wBefore, wAfter] of BREAKPOINT_PAIRS) {
        await page.setViewportSize({ width: wBefore, height: 900 });
        const before = await snapshotTextMetrics(page);
        const beforeMap = new Map(before.items.map((item) => [item.id, item]));

        await page.setViewportSize({ width: wAfter, height: 900 });
        const after = await snapshotTextMetrics(page);
        if (after.overflow > 1) {
          violations.push(`${route.path} overflow @${wAfter}x900: +${after.overflow}px`);
        }

        for (const item of after.items) {
          if (item.size < 10.95) {
            violations.push(`${route.path} sub-11px @${wAfter}: "${item.text}" = ${item.size}px`);
          }
          const prev = beforeMap.get(item.id);
          if (prev && item.size < prev.size - 0.5) {
            violations.push(
              `${route.path} shrink ${wBefore}->${wAfter}: "${item.text}" ${prev.size}px -> ${item.size}px`
            );
          }
        }
      }
    }

    expect(violations, `Inner route typography regressions (${lang})`).toEqual([]);
  });
}
