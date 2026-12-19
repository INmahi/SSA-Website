/**
 * generic/types.ts
 *
 * The shape of a "site config": everything the generic checks need to know about one website.
 * The generic checks (crawl.spec.ts, phone.spec.ts) work on any site; each site only fills in
 * this object in its own folder, e.g. sites/science-arena/site.config.ts.
 *
 * To check a new website later: copy sites/science-arena/site.config.ts into
 * sites/<new-site>/site.config.ts, change the values, and run with SITE=<new-site>.
 */

export type SiteConfig = {
  /** Short name used in reports, e.g. "SUST Science Arena". */
  name: string;

  /** Full address of the live site, no trailing slash, e.g. "https://example.org". */
  baseURL: string;

  /** Pages the crawler starts from. It follows links from these to find the rest of the site. */
  startPaths: string[];

  /**
   * Pages the crawler should NOT open in a browser (sign-in pages, admin, editors...).
   * Links to them are still checked for a working answer from the server, just not rendered.
   * Each entry is a regular expression tested against the path, e.g. /^\/admin/.
   */
  skipPaths: RegExp[];

  /** Stop after this many pages, so a site with endless links can't run forever. */
  maxPages: number;

  /** Pages to open at phone size in phone.spec.ts. */
  phonePaths: string[];

  /**
   * Optional: accessible name of the phone menu button (the "hamburger"), e.g. "Open menu".
   * When set, phone.spec.ts taps it on the first phone page and checks a menu appears.
   */
  phoneMenuButton?: string;

  /**
   * Browser console errors that are known and harmless. Any console error whose text matches
   * one of these regular expressions is ignored. Keep this list short: every entry hides errors.
   */
  ignoreConsole: RegExp[];

  /**
   * Network requests to ignore (ads, analytics, third-party widgets that fail for robots).
   * Matched against the full request URL.
   */
  ignoreRequests: RegExp[];

  /**
   * Requests the browser never sends to the live site; they are answered with an empty
   * "204 No Content" instead. Use it for things a robot visit should not change, such as
   * view counters. Optional.
   */
  blockRequests?: RegExp[];

  /**
   * Whether a broken link to ANOTHER website (Facebook, Google...) fails the run.
   * Many big sites block automated checks, so by default these are only listed as warnings.
   */
  failOnExternalLinks: boolean;

  /**
   * Pages to photograph for the screenshot comparison (generic/visual.spec.ts), at desktop and
   * phone size. fullPage: true photographs the whole page; otherwise only the first screen (what
   * a visitor sees before scrolling), which changes less often when new content is added.
   */
  visualPages: { path: string; fullPage?: boolean }[];

  /**
   * CSS selectors of parts that move or change on their own and are SMALL (counters, a clock).
   * They are covered with a solid pink box in the screenshots so they never cause a false alarm.
   */
  visualMask: string[];

  /**
   * CSS selectors of parts that move on their own and are LARGE (a full-screen background
   * animation, a rotating photo wheel). They are made invisible for the screenshot instead of
   * boxed, so the text and buttons on top of them are still compared.
   */
  visualHide: string[];

  /**
   * How much of a screenshot may differ before it counts as changed, as a fraction of its
   * pixels (0.02 = 2%). Small differences come from font smoothing; a broken layout changes
   * far more.
   */
  visualMaxDiffRatio: number;
};
