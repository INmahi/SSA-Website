/**
 * generic/page-watch.ts
 *
 * Listens to a browser tab and writes down everything that goes wrong while pages load:
 *   - errors printed to the browser console
 *   - JavaScript crashes on the page
 *   - network requests that fail (no answer at all)
 *   - requests the server answers with an error code (404, 500...)
 *
 * It also has small helpers every check uses: open a page, scroll it so lazy content loads,
 * and find images that failed to load.
 *
 * Works on any site; what to ignore comes from the site config (generic/types.ts).
 */
import type { Page } from "@playwright/test";
import type { SiteConfig } from "./types";

/** One thing that went wrong, tied to the page it happened on. */
export type Problem = {
  /** Path of the page the visitor was on, e.g. "/events". */
  page: string;
  /** What kind of problem it is. */
  kind: "page-status" | "console-error" | "page-crash" | "failed-request" | "bad-response" | "broken-image" | "broken-link" | "too-wide" | "menu";
  /** Human-readable details: the message, the failing address, the status code. */
  detail: string;
};

/**
 * Starts listening on `page`. Every problem found is pushed into the returned `problems` list,
 * labelled with whatever path `setCurrent()` was last given.
 */
export function watchPage(page: Page, site: SiteConfig) {
  const problems: Problem[] = [];
  let current = "/";
  const ignored = (url: string) => site.ignoreRequests.some((re) => re.test(url));

  // 1. Console errors (what you'd see in red in the browser's DevTools console).
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (site.ignoreConsole.some((re) => re.test(text))) return;
    // Failed loads are also printed to the console; they are already caught below as
    // bad responses, so skip the duplicate.
    if (/^Failed to load resource/.test(text)) return;
    problems.push({ page: current, kind: "console-error", detail: text.slice(0, 500) });
  });

  // 2. Uncaught JavaScript errors: the page code crashed.
  page.on("pageerror", (err) => {
    problems.push({ page: current, kind: "page-crash", detail: String(err.message).slice(0, 500) });
  });

  // 3. Requests that got no answer (server down, DNS error, blocked...).
  page.on("requestfailed", (req) => {
    const why = req.failure()?.errorText ?? "unknown";
    // "Aborted" means the browser itself cancelled the request (for example Next.js prefetching
    // a page and then not needing it, or us moving to the next page). Not a site problem.
    if (/ERR_ABORTED|NS_BINDING_ABORTED|cancelled/i.test(why)) return;
    if (ignored(req.url())) return;
    problems.push({ page: current, kind: "failed-request", detail: `${why}: ${req.url()}` });
  });

  // 4. Requests the server answered with an error status (400 and up).
  page.on("response", (res) => {
    if (res.status() < 400 || ignored(res.url())) return;
    problems.push({ page: current, kind: "bad-response", detail: `${res.status()} ${res.url()}` });
  });

  return {
    problems,
    /** Tell the watcher which page we are on, so problems are labelled correctly. */
    setCurrent(path: string) {
      current = path;
    },
  };
}

/**
 * Answers the config's blockRequests with an empty 204 without sending them to the site, so a
 * robot visit doesn't change anything (for example article view counts). Call before opening pages.
 */
export async function blockRequests(page: Page, site: SiteConfig) {
  const block = site.blockRequests ?? [];
  if (!block.length) return;
  await page.route((url) => block.some((re) => re.test(url.href)), (route) => route.fulfill({ status: 204, body: "" }));
}

/**
 * Opens `path`, waits for it to settle and scrolls through it so lazy images, scroll animations
 * and count-up numbers all load. Returns the HTTP status of the page (0 if there was no answer).
 */
export async function openAndSettle(page: Page, path: string): Promise<number> {
  const res = await page.goto(path, { waitUntil: "domcontentloaded" });
  await page.waitForLoadState("load").catch(() => {});
  await scrollThrough(page);
  // "networkidle" = no requests for half a second. Some pages poll forever, so don't wait long.
  await page.waitForLoadState("networkidle", { timeout: 8_000 }).catch(() => {});
  return res?.status() ?? 0;
}

/** Scrolls to the bottom of the page in steps, then back to the top. */
export async function scrollThrough(page: Page) {
  await page.evaluate(async () => {
    const step = Math.max(300, Math.floor(window.innerHeight * 0.8));
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
}

/** Addresses of images on the page that finished loading but have no picture (broken). */
export async function brokenImages(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    Array.from(document.images)
      // complete = the browser is done with it; naturalWidth 0 = no picture came back.
      .filter((img) => img.complete && img.naturalWidth === 0 && (img.currentSrc || img.src))
      .map((img) => img.currentSrc || img.src),
  );
}

/** Every link address on the page, made absolute (relative links resolved by the browser). */
export async function linksOnPage(page: Page): Promise<string[]> {
  return page.$$eval("a[href]", (as) => as.map((a) => (a as HTMLAnchorElement).href));
}

/** Turns a list of problems into a readable block of text for the test report. */
export function formatProblems(problems: Problem[]): string {
  if (!problems.length) return "No problems found.";
  return problems.map((p, i) => `${i + 1}. [${p.kind}] on ${p.page}\n   ${p.detail}`).join("\n");
}
