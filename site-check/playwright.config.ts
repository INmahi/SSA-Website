/**
 * playwright.config.ts
 *
 * Tells Playwright (the browser-testing tool) what to run and how.
 *
 * Two "projects" run on every check:
 *   - desktop: the full-site crawl (generic/crawl.spec.ts), the site's own checks
 *              (sites/<site>/*.spec.ts, e.g. sign-in and test registration) and the screenshot
 *              comparison (generic/visual.spec.ts), in a desktop Chrome.
 *   - phone:   the phone-size pass (generic/phone.spec.ts) and the screenshot comparison, in a
 *              phone-sized Chrome.
 *
 * Which site is checked comes from sites/index.ts (SITE environment variable, default
 * "science-arena"). Run everything with `npx playwright test` from this folder.
 */
import { defineConfig, devices } from "@playwright/test";
import { site, SITE_NAME } from "./sites";

const inCI = !!process.env.CI; // GitHub Actions sets CI=true

export default defineConfig({
  // Where test files live. Each project below picks the files it runs.
  testDir: ".",

  // Time limit for one test. The crawl raises its own limit (it visits ~100 pages).
  timeout: 2 * 60_000,
  expect: { timeout: 15_000 },

  // Where screenshot baselines are kept: one folder per site and per screen size, e.g.
  // sites/science-arena/screenshots/phone/home.png. They are committed to git.
  snapshotPathTemplate: `{testDir}/sites/${SITE_NAME}/screenshots/{projectName}/{arg}{ext}`,

  // On GitHub, try a failed test once more before calling it broken, so a one-off network
  // blip doesn't send you an email. Locally, fail at once so problems are easy to see.
  retries: inCI ? 1 : 0,

  // One browser at a time: gentle on the live site and keeps results easy to read.
  workers: 1,

  // A forgotten `test.only` must never silently skip the rest on GitHub.
  forbidOnly: inCI,

  // "list" prints results as they run. "html" writes playwright-report/ with screenshots,
  // which GitHub keeps for you to download when a run fails.
  reporter: [["list"], ["html", { open: "never" }]],

  use: {
    baseURL: site.baseURL,
    screenshot: "only-on-failure", // picture of the page when a check fails
    trace: "retain-on-failure", //    step-by-step recording of failed tests (open with `npx playwright show-trace`)
    navigationTimeout: 45_000, //     Netlify can be slow on the first visit of the day
    // Identify the checker in the site's logs, so its visits are easy to tell apart.
    userAgent: `${devices["Desktop Chrome"].userAgent} SSA-site-check`,
  },

  projects: [
    {
      name: "desktop",
      testMatch: [/generic[\\/](crawl|visual)\.spec\.ts$/, new RegExp(`sites[\\\\/]${SITE_NAME}[\\\\/].*\\.spec\\.ts$`)],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "phone",
      testMatch: /generic[\\/](phone|visual)\.spec\.ts$/,
      use: { ...devices["Pixel 7"] }, // Chrome on a 412px-wide phone screen, with touch
    },
  ],
});
