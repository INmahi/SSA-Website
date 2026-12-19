/**
 * generic/phone.spec.ts
 *
 * PHONE-SIZE CHECK. Works on any site. Playwright runs this file in the "phone" project
 * (see playwright.config.ts), which uses a phone-sized screen and a touch browser.
 *
 * For each page in the site config's phonePaths it checks:
 *   - the page loads (no error status)
 *   - nothing on it is wider than the screen (no sideways scrolling)
 *   - no console errors, crashes, failed requests or broken images
 * and, if phoneMenuButton is set, that tapping the menu button opens a menu.
 *
 * A screenshot is attached automatically for any page that fails.
 */
import { test, expect } from "@playwright/test";
import { site } from "../sites";
import { watchPage, blockRequests, openAndSettle, brokenImages, formatProblems } from "./page-watch";

for (const path of site.phonePaths) {
  test(`phone size: ${path} fits the screen and loads cleanly`, async ({ page }) => {
    await blockRequests(page, site);
    const watcher = watchPage(page, site);
    watcher.setCurrent(path);

    const status = await openAndSettle(page, path);
    expect(status, `${path} answered ${status}`).toBeLessThan(400);

    for (const src of await brokenImages(page)) watcher.problems.push({ page: path, kind: "broken-image", detail: src });

    // Wider than the screen = the visitor can scroll sideways, which usually means a layout bug.
    const { contentWidth, screenWidth } = await page.evaluate(() => ({
      contentWidth: document.documentElement.scrollWidth,
      screenWidth: window.innerWidth,
    }));
    if (contentWidth > screenWidth + 1) {
      watcher.problems.push({ page: path, kind: "too-wide", detail: `page is ${contentWidth}px wide on a ${screenWidth}px screen` });
    }

    // The phone menu only needs checking once, on the first page.
    if (site.phoneMenuButton && path === site.phonePaths[0]) {
      const button = page.getByRole("button", { name: site.phoneMenuButton });
      if (await button.isVisible()) {
        await button.click();
        // After opening, the same button is relabelled (e.g. "Close menu") and a nav appears.
        const menuOpen = await page.getByRole("button", { expanded: true }).first().isVisible().catch(() => false);
        if (!menuOpen) watcher.problems.push({ page: path, kind: "menu", detail: `tapping "${site.phoneMenuButton}" did not open the menu` });
      } else {
        watcher.problems.push({ page: path, kind: "menu", detail: `no "${site.phoneMenuButton}" button at phone size` });
      }
    }

    expect(watcher.problems, formatProblems(watcher.problems)).toEqual([]);
  });
}
