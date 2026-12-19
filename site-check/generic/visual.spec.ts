/**
 * generic/visual.spec.ts
 *
 * SCREENSHOT COMPARISON ("visual regression"). Works on any site. Tagged @visual.
 *
 * The other checks catch pages that break; this one catches pages that still load but LOOK
 * wrong: overlapping text, a squashed or missing section, a style that stopped loading.
 *
 * How it works:
 *   - For each page in the site config's visualPages, it takes a screenshot and compares it with
 *     the saved "baseline" picture of that page in sites/<site>/screenshots/<desktop|phone>/.
 *   - Playwright runs this file in both the desktop and the phone project (playwright.config.ts),
 *     so every page is compared at both sizes.
 *   - If more than visualMaxDiffRatio of the pixels differ, the check fails. The report then has
 *     three pictures: expected (baseline), actual (today) and diff (changes in red).
 *
 * To keep false alarms away:
 *   - Animations are switched off and the browser asks for "reduced motion", which this site
 *     respects, so fade-ins and moving parts settle at once.
 *   - Small parts that change by themselves (visualMask in the site config) are covered with a
 *     box; large moving parts (visualHide) are made invisible for the screenshot.
 *   - The page is scrolled through first, so lazy images and scroll reveals have all loaded.
 *
 * When a design change is intended, the baselines must be refreshed. See "Updating the
 * screenshots" in site-check/README.md (one button on GitHub, or `npm run update-screenshots`).
 */
import { test, expect } from "@playwright/test";
import { site } from "../sites";
import { openAndSettle } from "./page-watch";

// Ask for reduced motion: the site then shows reveal animations in their final state.
test.use({ reducedMotion: "reduce" });

/** Turns a path into a file-safe screenshot name: "/" -> "home", "/auth/login" -> "auth-login". */
const shotName = (path: string) => (path.replace(/^\/|\/$/g, "").replace(/[^a-z0-9]+/gi, "-") || "home") + ".png";

test.describe("screenshot comparison @visual", () => {
  for (const { path, fullPage } of site.visualPages) {
    test(`${path} looks the same as its saved screenshot`, async ({ page }) => {
      const status = await openAndSettle(page, path);
      expect(status, `${path} answered ${status}`).toBeLessThan(400);

      // Wait for web fonts (Archivo, Newsreader...), or text would be photographed in a
      // fallback font and differ from the baseline.
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => window.scrollTo(0, 0));

      // Make the large moving parts (visualHide) invisible. visibility keeps their space, so the
      // layout around them is the same as a visitor sees.
      if (site.visualHide.length) {
        await page.addStyleTag({ content: `${site.visualHide.join(", ")} { visibility: hidden !important; }` });
      }

      await expect(page).toHaveScreenshot(shotName(path), {
        fullPage: !!fullPage,
        mask: site.visualMask.map((selector) => page.locator(selector)),
        animations: "disabled", // freeze CSS animations and transitions at their end
        caret: "hide", //          hide the blinking text cursor
        maxDiffPixelRatio: site.visualMaxDiffRatio,
        timeout: 30_000, //        retries for up to 30 s until two shots in a row match (page settled)
      });
    });
  }
});
