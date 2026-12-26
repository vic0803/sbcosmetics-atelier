import { defineConfig } from "@playwright/test";

/**
 * Visual regression suite for the storefront design system.
 * Runs against an already-running dev server (`npm run dev`, port 3001)
 * unless PLAYWRIGHT_BASE_URL points elsewhere.
 *
 *   npm run test:visual           # compare against committed baselines
 *   npm run test:visual:update    # re-capture baselines after an intended change
 */
export default defineConfig({
  testDir: "./e2e",
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  timeout: 90_000,
  expect: {
    timeout: 15_000,
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      // Absolute budget, not a ratio: on a 4000px-tall full page a ratio hides
      // a broken header (≈170 px), which is exactly what this suite must catch.
      maxDiffPixels: 20,
    },
  },
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3001",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    browserName: "chromium",
    reducedMotion: "reduce",
    locale: "uk-UA",
    timezoneId: "Europe/Kyiv",
  },
});
