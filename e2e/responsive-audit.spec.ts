import { expect, test } from "@playwright/test";
import { assertCheckoutFormLoaded, prepareSeededCheckout } from "./fixtures/checkout";

const PAGES = [
  { name: "home", path: "/" },
  { name: "catalog", path: "/catalog" },
  { name: "product", path: "/product/serum-gel" },
  { name: "checkout", path: "/checkout" },
  { name: "account", path: "/account" },
  { name: "contacts", path: "/contacts" },
  { name: "atelier", path: "/atelier" },
  { name: "journal", path: "/journal" },
  { name: "quiz", path: "/quiz" },
  { name: "offer", path: "/offer" },
  { name: "privacy", path: "/privacy" },
  { name: "ui-kit", path: "/dev/ui-kit" },
] as const;

const VIEWPORTS = [
  { name: "375", width: 375, height: 812 },
  { name: "768", width: 768, height: 1024 },
  { name: "1024", width: 1024, height: 768 },
  { name: "1440", width: 1440, height: 900 },
  { name: "1920", width: 1920, height: 1080 },
] as const;

for (const vp of VIEWPORTS) {
  test.describe(`responsive @${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const p of PAGES) {
      test(`${p.name} @${vp.name} — no overflow, header overlap, or runtime errors`, async ({
        page,
      }) => {
        const pageErrors: string[] = [];
        page.on("pageerror", (err) => pageErrors.push(err.message));

        if (p.path === "/checkout") {
          await prepareSeededCheckout(page);
        } else {
          await page.addInitScript(() => {
            window.localStorage.clear();
            window.localStorage.setItem("sb_cookie_consent_v1", "essential");
          });
        }
        await page.goto(p.path, { waitUntil: "networkidle" });
        if (p.path === "/checkout") {
          await assertCheckoutFormLoaded(page);
        } else {
          await expect(page).toHaveURL(new RegExp(`${p.path === "/" ? "/$" : p.path}`));
        }
        await page.evaluate(() => document.fonts.ready);

        const metrics = await page.evaluate(() => {
          const vw = window.innerWidth;
          const docOverflow = document.documentElement.scrollWidth - vw;

          // Check visible interactive elements in <header> for pair overlaps
          const header = document.querySelector("header");
          const headerOverlaps: string[] = [];
          if (header) {
            const items = Array.from(header.querySelectorAll("a, button"))
              .map((el) => {
                const cs = getComputedStyle(el);
                const r = el.getBoundingClientRect();
                const visible =
                  cs.display !== "none" &&
                  cs.visibility !== "hidden" &&
                  parseFloat(cs.opacity) > 0 &&
                  r.width > 1 &&
                  r.height > 1 &&
                  r.top < 120;
                return { el, r, visible };
              })
              .filter((x) => x.visible);

            for (let i = 0; i < items.length; i++) {
              for (let j = i + 1; j < items.length; j++) {
                const a = items[i].r;
                const b = items[j].r;
                if (items[i].el.contains(items[j].el) || items[j].el.contains(items[i].el)) {
                  continue;
                }
                const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
                const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
                if (overlapX > 2 && overlapY > 2) {
                  const labelA =
                    items[i].el.getAttribute("aria-label") ||
                    items[i].el.textContent?.trim().slice(0, 20) ||
                    items[i].el.tagName;
                  const labelB =
                    items[j].el.getAttribute("aria-label") ||
                    items[j].el.textContent?.trim().slice(0, 20) ||
                    items[j].el.tagName;
                  headerOverlaps.push(`"${labelA}" overlaps "${labelB}" (${Math.round(overlapX)}x${Math.round(overlapY)}px)`);
                }
              }
            }
          }

          // Check for elements clipping past the right edge (ignoring horizontal scroll containers & clipped ancestors)
          const isInsideOverflowHiddenOrScroll = (el: Element): boolean => {
            let cur = el.parentElement;
            while (cur && cur !== document.body) {
              const cs = getComputedStyle(cur);
              if (
                cs.overflowX === "hidden" ||
                cs.overflowX === "clip" ||
                cs.overflowX === "auto" ||
                cs.overflowX === "scroll"
              ) {
                return true;
              }
              cur = cur.parentElement;
            }
            return false;
          };

          const clippedControls: string[] = [];
          const smallTargets: string[] = [];
          for (const el of Array.from(document.querySelectorAll("button, a, input, select"))) {
            const cs = getComputedStyle(el);
            if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) {
              continue;
            }
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (el.closest("[inert], [aria-hidden='true']")) continue;

            if (r.right > vw + 2 && !isInsideOverflowHiddenOrScroll(el)) {
              const label =
                el.getAttribute("aria-label") || el.textContent?.trim().slice(0, 24) || el.tagName;
              clippedControls.push(`${el.tagName.toLowerCase()} "${label}" right=${Math.round(r.right)}px > vw=${vw}`);
            }

            // WCAG 2.2 AA minimum target size: 24x24px for standalone buttons
            // Locked zones (Header UA/EN toggle, HomeClient carousel dot indicators) are tracked separately.
            if (el.tagName === "BUTTON" && (r.width < 24 || r.height < 24)) {
              const label =
                el.getAttribute("aria-label") || el.textContent?.trim().slice(0, 24) || "button";
              const isLockedHeaderLang =
                Boolean(el.closest("header")) && (label === "UA" || label === "EN");
              const isLockedHomeCarouselDot = /^Позиція \d+ з \d+$/.test(label);
              if (!isLockedHeaderLang && !isLockedHomeCarouselDot) {
                smallTargets.push(`"${label}" (${Math.round(r.width)}x${Math.round(r.height)}px)`);
              }
            }
          }

          return { docOverflow, headerOverlaps, clippedControls, smallTargets };
        });

        expect(pageErrors, `Runtime errors on ${p.path}`).toEqual([]);
        expect(metrics.docOverflow, `Horizontal overflow on ${p.path} @${vp.name}`).toBeLessThanOrEqual(1);
        expect(metrics.headerOverlaps, `Header overlap on ${p.path} @${vp.name}`).toEqual([]);
        expect(metrics.clippedControls, `Clipped controls on ${p.path} @${vp.name}`).toEqual([]);
        expect(metrics.smallTargets, `Buttons <24x24px on ${p.path} @${vp.name}`).toEqual([]);
      });
    }
  });
}
