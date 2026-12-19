/**
 * generic/crawl.spec.ts
 *
 * THE MAIN DAILY CHECK. Works on any site (settings come from sites/<site>/site.config.ts).
 *
 * What it does, in order:
 *   1. Starts at the config's startPaths and opens each page in a real browser (desktop size).
 *   2. On every page it records console errors, JavaScript crashes, failed or error-status
 *      network requests, and broken images (see page-watch.ts).
 *   3. It collects every link on the page. Links to the same site are opened next (the crawl);
 *      links to pages in skipPaths, and links with ?query parts, are only asked for a status.
 *   4. Links to other websites are checked at the end. By default these only produce warnings,
 *      because sites like Facebook block robots.
 *   5. If anything was found, the test fails and the report lists every problem with the page
 *      it was on. A screenshot of the last page is attached automatically on failure.
 */
import { test, expect, type APIRequestContext } from "@playwright/test";
import { site } from "../sites";
import { watchPage, blockRequests, openAndSettle, brokenImages, linksOnPage, formatProblems, type Problem } from "./page-watch";

/** True if a path should not be opened in the browser (sign-in pages, admin...). */
const isSkipped = (path: string) => site.skipPaths.some((re) => re.test(path));

/** Asks the server for a link without opening it in the browser. Returns the status, or 0. */
async function statusOf(request: APIRequestContext, url: string): Promise<number> {
  try {
    // Some servers refuse HEAD requests, so use GET. maxRedirects follows redirects (e.g. to login).
    const res = await request.get(url, { maxRedirects: 5, timeout: 20_000, failOnStatusCode: false });
    return res.status();
  } catch {
    return 0; // no answer at all (DNS error, timeout...)
  }
}

test(`every page of ${site.name} loads cleanly and has no broken links`, async ({ page, request }, testInfo) => {
  // The whole crawl is one test, so give it plenty of time.
  test.setTimeout(25 * 60_000);

  const origin = new URL(site.baseURL).origin;
  await blockRequests(page, site);
  const watcher = watchPage(page, site);
  const problems = watcher.problems;

  const queue: string[] = [...site.startPaths]; // pages still to open
  const visited = new Set<string>(); //            pages already opened
  const foundOn = new Map<string, string>(); //    link address -> first page it was found on
  const toCheckOnly = new Set<string>(); //         same-site links checked by status only
  const external = new Set<string>(); //            links to other websites
  const throttled: string[] = []; //               pages refused once, then fine on a retry

  // ---- Step 1-3: crawl the site page by page ----
  while (queue.length && visited.size < site.maxPages) {
    const path = queue.shift()!;
    if (visited.has(path)) continue;
    visited.add(path);
    watcher.setCurrent(path);

    const before = problems.length;
    let status = await openAndSettle(page, path);
    if (status === 403 || status === 429) {
      // Netlify sometimes refuses a burst of robot requests from GitHub's machines (403/429).
      // Wait and try once more; only a page that is still refused counts as a problem.
      problems.splice(before);
      await page.waitForTimeout(10_000);
      status = await openAndSettle(page, path);
      if (status < 400) throttled.push(path);
    }
    if (status === 0 || status >= 400) {
      problems.push({ page: path, kind: "page-status", detail: `page answered ${status || "nothing"}` });
      continue; // nothing useful to read on an error page
    }

    for (const src of await brokenImages(page)) problems.push({ page: path, kind: "broken-image", detail: src });

    for (const href of await linksOnPage(page)) {
      let url: URL;
      try {
        url = new URL(href);
      } catch {
        problems.push({ page: path, kind: "broken-link", detail: `not a valid address: ${href}` });
        continue;
      }
      if (!/^https?:$/.test(url.protocol)) continue; // mailto:, tel:, javascript: are not web pages
      if (!foundOn.has(url.href)) foundOn.set(url.href, path);

      if (url.origin !== origin) {
        external.add(url.href);
      } else if (url.search || isSkipped(url.pathname)) {
        // Same site, but either a filtered view (?field=...) or a page we don't render.
        toCheckOnly.add(url.href);
      } else if (!visited.has(url.pathname) && !queue.includes(url.pathname)) {
        queue.push(url.pathname); // the #hash part is ignored: same page
      }
    }
  }

  // ---- Same-site links we did not open: ask the server for each one ----
  watcher.setCurrent("(link check)");
  for (const href of toCheckOnly) {
    const status = await statusOf(request, href);
    if (status === 0 || status >= 400) problems.push({ page: foundOn.get(href) ?? "?", kind: "broken-link", detail: `${status || "no answer"} ${href}` });
  }

  // ---- Step 4: links to other websites ----
  const externalProblems: Problem[] = [];
  for (const href of external) {
    if (site.ignoreRequests.some((re) => re.test(href))) continue;
    const status = await statusOf(request, href);
    if (status === 0 || status >= 400) externalProblems.push({ page: foundOn.get(href) ?? "?", kind: "broken-link", detail: `${status || "no answer"} ${href}` });
  }
  if (externalProblems.length) {
    // Shown in the report as a warning. Only fails the run if the site config says so.
    testInfo.annotations.push({ type: "warning", description: `${externalProblems.length} link(s) to other websites did not answer cleanly` });
    await testInfo.attach("external-link-warnings.txt", { body: formatProblems(externalProblems), contentType: "text/plain" });
    if (site.failOnExternalLinks) problems.push(...externalProblems);
  }

  // ---- Step 5: report ----
  if (throttled.length) {
    testInfo.annotations.push({ type: "warning", description: `${throttled.length} page(s) were refused once (403/429) and loaded on a retry: ${throttled.join(", ")}` });
  }
  await testInfo.attach("pages-checked.txt", { body: [...visited].join("\n"), contentType: "text/plain" });
  if (visited.size >= site.maxPages) {
    testInfo.annotations.push({ type: "warning", description: `stopped at maxPages (${site.maxPages}); raise it in the site config` });
  }
  await testInfo.attach("problems.txt", { body: formatProblems(problems), contentType: "text/plain" });

  // The message shown when this fails lists every problem, so the email/report says what broke.
  expect(problems, `Checked ${visited.size} pages. Problems:\n${formatProblems(problems)}`).toEqual([]);
});
