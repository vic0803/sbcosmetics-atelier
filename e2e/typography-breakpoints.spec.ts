import { expect, test, type Page } from "@playwright/test";
import { assertCheckoutFormLoaded, prepareSeededCheckout } from "./fixtures/checkout";

/**
 * Computed Typography Breakpoint Regression Guard (F12 / F24).
 *
 * Guarantees against false PASS:
 *  - Asserts HTTP 200, destination URL, rendered locale, `<main>` presence, and non-empty sample count.
 *  - Stamps stable `data-sb-typo-id` attributes once after initial load (never compares by shifting DOM index).
 *  - Checks minimum font size (>= 11px) BOTH before and after every breakpoint pair.
 *  - Checks local text-block overflow and document horizontal overflow.
 *  - Covers `<header>`, `<main>`, and `<footer>` across all key production storefront routes
 *    (Home, Catalog, PDP, seeded Checkout, Account, Quiz, Journal Article, Atelier, Journal,
 *    Contacts, Offer, Privacy) and explicitly asserts all 5 CreamAlchemySection captions across
 *    heights 720, 768, 900, 1080, 1440.
 */

const BREAKPOINT_PAIRS: ReadonlyArray<readonly [number, number]> = [
  [639, 640],
  [767, 768],
  [1023, 1024],
  [1279, 1280],
  [1439, 1440],
  [1535, 1536],
];

const VIEWPORT_HEIGHTS = [720, 768, 900, 1080, 1440] as const;

const STOREFRONT_ROUTES = [
  { name: "catalog", path: "/catalog" },
  { name: "product", path: "/product/serum-gel" },
  { name: "checkout", path: "/checkout" },
  { name: "account", path: "/account" },
  { name: "quiz", path: "/quiz" },
  { name: "journal-article", path: "/journal/barrier-science-cold-season" },
  { name: "atelier", path: "/atelier" },
  { name: "journal", path: "/journal" },
  { name: "contacts", path: "/contacts" },
  { name: "offer", path: "/offer" },
  { name: "privacy", path: "/privacy" },
] as const;

const CREAM_CAPTIONS: Record<"uk" | "en", readonly string[]> = {
  uk: ["Чисті активи", "Холодне пресування", "Ручна робота", "Формула готова", "Оксамитовий фініш"],
  en: ["Pure Actives", "Cold-Pressed Oils", "Handcrafted", "Signature Formula", "Velvet Satin Finish"],
};

async function stampStableIds(page: Page): Promise<number> {
  return page.evaluate(() => {
    const main = document.querySelector("main");
    if (!main) return 0;
    const roots = [
      document.querySelector("header"),
      main,
      document.querySelector("footer"),
    ].filter((r): r is HTMLElement => Boolean(r));

    let nextId = 1;
    for (const root of roots) {
      const els = root.querySelectorAll<HTMLElement>(
        "h1, h2, h3, h4, p, span, a, button, blockquote, label"
      );
      for (const el of els) {
        const directText = Array.from(el.childNodes)
          .filter((n) => n.nodeType === Node.TEXT_NODE)
          .map((n) => n.textContent?.trim() ?? "")
          .join(" ")
          .trim();
        if (!directText) continue;
        el.dataset.sbTypoId = String(nextId++);
      }
    }
    return nextId - 1;
  });
}

async function snapshotTextMetrics(page: Page) {
  return page.evaluate(() => {
    const main = document.querySelector("main");
    if (!main) {
      return {
        hasMain: false,
        overflow: 9999,
        items: [] as Array<{
          id: string;
          text: string;
          size: number;
          localOverflow: number;
        }>,
      };
    }

    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-sb-typo-id]"));
    const items: Array<{ id: string; text: string; size: number; localOverflow: number }> = [];

    for (const el of els) {
      const id = el.dataset.sbTypoId;
      if (!id) continue;

      const directText = Array.from(el.childNodes)
        .filter((n) => n.nodeType === Node.TEXT_NODE)
        .map((n) => n.textContent?.trim() ?? "")
        .join(" ")
        .trim();
      if (!directText) continue;

      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (
        cs.display === "none" ||
        cs.visibility === "hidden" ||
        r.width < 1 ||
        r.height < 1
      ) {
        continue;
      }

      // Exclude tiny numeric counter badges over icons (documented §7 exception)
      if (/^\d{1,2}$/.test(directText) && r.width <= 24 && r.height <= 24) continue;
      // Exclude announcement marquee items inside overflow-hidden strip
      if (el.closest(".animate-announcement-marquee")) continue;

      const size = Number(parseFloat(cs.fontSize).toFixed(2));
      const isBlockText = /^(H1|H2|H3|H4|P|BLOCKQUOTE)$/.test(el.tagName);
      const isClipped =
        cs.overflowX === "hidden" ||
        cs.overflowX === "auto" ||
        cs.overflowX === "scroll" ||
        cs.textOverflow === "ellipsis" ||
        cs.whiteSpace === "nowrap";
      const localOverflow =
        isBlockText && !isClipped && el.clientWidth > 0
          ? Math.max(0, Math.round(el.scrollWidth - el.clientWidth))
          : 0;

      items.push({ id, text: directText.slice(0, 36), size, localOverflow });
    }

    return {
      hasMain: true,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      items,
    };
  });
}

async function assertRenderedLocale(page: Page, lang: "uk" | "en") {
  const expectedText = lang === "uk" ? /Каталог|Ательє|Журнал/ : /Catalog|Atelier|Journal/;
  await expect(page.locator("header").first()).toContainText(expectedText);
}

for (const lang of ["uk", "en"] as const) {
  test(`home computed typography & 5 CreamAlchemy captions never shrink (heights 720-1440) · ${lang}`, async ({
    page,
  }) => {
    await page.addInitScript((locale) => {
      window.localStorage.clear();
      window.localStorage.setItem("sb_cookie_consent_v1", "essential");
      window.localStorage.setItem("sb_atelier_lang", locale);
    }, lang);

    await page.setViewportSize({ width: 1023, height: 900 });
    const resp = await page.goto("/", { waitUntil: "networkidle" });
    expect(resp?.status(), "Home must return HTTP 200").toBe(200);
    await expect(page).toHaveURL(/\/$/);
    await assertRenderedLocale(page, lang);
    await page.evaluate(() => document.fonts.ready);

    const stamped = await stampStableIds(page);
    expect(stamped, "Home must contain measurable text elements").toBeGreaterThan(20);

    const violations: string[] = [];

    for (const height of VIEWPORT_HEIGHTS) {
      for (const [wBefore, wAfter] of BREAKPOINT_PAIRS) {
        await page.setViewportSize({ width: wBefore, height });
        const before = await snapshotTextMetrics(page);
        expect(before.hasMain).toBe(true);
        expect(before.items.length).toBeGreaterThan(10);
        if (before.overflow > 1) {
          violations.push(`overflow @${wBefore}x${height}: +${before.overflow}px`);
        }
        for (const item of before.items) {
          if (item.size < 10.95) {
            violations.push(`sub-11px before @${wBefore}x${height}: "${item.text}" = ${item.size}px`);
          }
          if (item.localOverflow > 1) {
            violations.push(`local-overflow before @${wBefore}x${height}: "${item.text}" +${item.localOverflow}px`);
          }
        }
        const beforeMap = new Map(before.items.map((item) => [item.id, item]));

        await page.setViewportSize({ width: wAfter, height });
        const after = await snapshotTextMetrics(page);
        expect(after.hasMain).toBe(true);
        expect(after.items.length).toBeGreaterThan(10);
        if (after.overflow > 1) {
          violations.push(`overflow @${wAfter}x${height}: +${after.overflow}px`);
        }

        for (const item of after.items) {
          if (item.size < 10.95) {
            violations.push(`sub-11px after @${wAfter}x${height}: "${item.text}" = ${item.size}px`);
          }
          if (item.localOverflow > 1) {
            violations.push(`local-overflow after @${wAfter}x${height}: "${item.text}" +${item.localOverflow}px`);
          }
          const prev = beforeMap.get(item.id);
          if (prev && item.size < prev.size - 0.5) {
            violations.push(
              `shrink ${wBefore}->${wAfter} (h=${height}): "${item.text}" ${prev.size}px -> ${item.size}px`
            );
          }
        }

        // Explicit CreamAlchemySection 5-caption guard on 1023 -> 1024px across every height
        if (wBefore === 1023 && wAfter === 1024) {
          const afterMap = new Map(after.items.map((item) => [item.id, item]));
          for (const caption of CREAM_CAPTIONS[lang]) {
            const prevCap = before.items.find((i) => i.text === caption);
            const nextCap = prevCap ? afterMap.get(prevCap.id) : undefined;
            if (!prevCap || !nextCap) {
              violations.push(`missing CreamAlchemy caption "${caption}" @1023->1024 (h=${height})`);
            } else if (nextCap.size < prevCap.size - 0.5) {
              violations.push(
                `CreamAlchemy shrink "${caption}" @1023->1024 (h=${height}): ${prevCap.size}px -> ${nextCap.size}px`
              );
            }
          }
        }
      }
    }

    expect(violations, `Typography regressions on / (${lang})`).toEqual([]);
  });
}

for (const lang of ["uk", "en"] as const) {
  test(`storefront routes computed typography never shrinks across breakpoints · ${lang}`, async ({
    page,
  }) => {
    const violations: string[] = [];

    for (const route of STOREFRONT_ROUTES) {
      if (route.path === "/checkout") {
        await prepareSeededCheckout(page, lang);
      } else {
        await page.addInitScript((locale) => {
          window.localStorage.clear();
          window.localStorage.setItem("sb_cookie_consent_v1", "essential");
          window.localStorage.setItem("sb_atelier_lang", locale);
        }, lang);
      }

      await page.setViewportSize({ width: 1023, height: 900 });
      const resp = await page.goto(route.path, { waitUntil: "networkidle" });
      expect(resp?.status(), `${route.path} must return HTTP 200`).toBe(200);
      if (route.path === "/checkout") {
        await assertCheckoutFormLoaded(page);
      } else {
        await expect(page).toHaveURL(new RegExp(`${route.path}$`));
      }
      await assertRenderedLocale(page, lang);
      await page.evaluate(() => document.fonts.ready);

      const stamped = await stampStableIds(page);
      expect(stamped, `${route.path} must contain measurable text`).toBeGreaterThan(5);

      for (const height of [720, 900] as const) {
        for (const [wBefore, wAfter] of BREAKPOINT_PAIRS) {
          await page.setViewportSize({ width: wBefore, height });
          const before = await snapshotTextMetrics(page);
          expect(before.hasMain).toBe(true);
          expect(before.items.length).toBeGreaterThan(5);
          if (before.overflow > 1) {
            violations.push(`${route.path} overflow @${wBefore}x${height}: +${before.overflow}px`);
          }
          for (const item of before.items) {
            if (item.size < 10.95) {
              violations.push(
                `${route.path} sub-11px before @${wBefore}x${height}: "${item.text}" = ${item.size}px`
              );
            }
          }
          const beforeMap = new Map(before.items.map((item) => [item.id, item]));

          await page.setViewportSize({ width: wAfter, height });
          const after = await snapshotTextMetrics(page);
          expect(after.hasMain).toBe(true);
          expect(after.items.length).toBeGreaterThan(5);
          if (after.overflow > 1) {
            violations.push(`${route.path} overflow @${wAfter}x${height}: +${after.overflow}px`);
          }

          for (const item of after.items) {
            if (item.size < 10.95) {
              violations.push(
                `${route.path} sub-11px after @${wAfter}x${height}: "${item.text}" = ${item.size}px`
              );
            }
            const prev = beforeMap.get(item.id);
            if (prev && item.size < prev.size - 0.5) {
              violations.push(
                `${route.path} shrink ${wBefore}->${wAfter} (h=${height}): "${item.text}" ${prev.size}px -> ${item.size}px`
              );
            }
          }
        }
      }
    }

    expect(violations, `Storefront route typography regressions (${lang})`).toEqual([]);
  });
}
