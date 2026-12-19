/**
 * sites/science-arena/site.config.ts
 *
 * Settings for checking the SUST Science Arena website.
 * The generic checks (generic/crawl.spec.ts and generic/phone.spec.ts) read this object.
 * The Science Arena-only checks (sign-in and test registration) are in account.spec.ts
 * next to this file.
 */
import type { SiteConfig } from "../../generic/types";

const config: SiteConfig = {
  name: "SUST Science Arena",

  // The live site on Netlify. Change this when the custom domain goes live.
  baseURL: "https://sust-science-arena.netlify.app",

  // The crawler starts here and follows links to every other public page (events, articles...).
  startPaths: ["/", "/events", "/team", "/alumni", "/contact", "/magazine"],

  // Pages that are not opened in the browser. Their links are still checked, just not rendered.
  skipPaths: [
    /^\/admin/, //            admin panel: needs a staff login
    /^\/auth\//, //           sign-in, sign-up and the email-link handler
    /^\/dashboard/, //        participant dashboard: needs a login (account.spec.ts covers it)
    /^\/magazine\/write/, //  article editor: needs a login
    /^\/magazine\/me/, //     "my articles": needs a login
    /^\/magazine\/review/, // reviewer queue: needs a reviewer login
  ],

  // 41 events + ~10 club pages + magazine articles and writers fit well under this.
  maxPages: 150,

  // Opened at phone size. The test event page is added at run time by account.spec.ts, not here.
  phonePaths: ["/", "/events", "/team", "/alumni", "/contact", "/magazine"],

  // aria-label of the header menu button on phones (src/components/site/header.tsx).
  phoneMenuButton: "Open menu",

  // Known harmless console messages. Empty on purpose: every console error is reported.
  ignoreConsole: [],

  // Requests that are allowed to fail without failing the run.
  ignoreRequests: [
    /google-analytics\.com|googletagmanager\.com/, // analytics, if ever added
    /facebook\.(com|net)|fbcdn\.net/, //              Facebook embeds and images often block robots
  ],

  // Never sent to the site: the daily visit to every article must not add a view each day.
  // (src/components/magazine/article-actions.tsx calls this when an article opens.)
  blockRequests: [/\/rest\/v1\/rpc\/increment_view/],

  // Facebook (every event links its original post) blocks robots, so external links only warn.
  failOnExternalLinks: false,

  // Screenshot comparison (generic/visual.spec.ts). The club pages that rarely change are
  // photographed whole; pages that get new events or articles often only show their first screen.
  visualPages: [
    { path: "/" }, //                          home: first screen (hero, header)
    { path: "/events" }, //                    events: first screen
    { path: "/magazine" }, //                  magazine: first screen
    { path: "/team", fullPage: true },
    { path: "/alumni", fullPage: true },
    { path: "/contact", fullPage: true },
    { path: "/auth/login", fullPage: true }, // sign-in page
  ],

  // Small parts that change on their own: covered with a box in screenshots.
  visualMask: [
    "span.tabular-nums[aria-label]", // count-up numbers (src/components/home/count-up.tsx)
  ],

  // Large moving parts: made invisible in screenshots, so the hero text on top is still compared.
  // (Boxing the hero canvas would cover the whole first screen of the home page.)
  visualHide: [
    "canvas", //      hero background animation (src/components/home/field-lines.tsx)
    ".hero-wheel", // rotating photo wheel in the hero (src/components/home/hero-wheel.tsx)
  ],

  visualMaxDiffRatio: 0.02,
};

export default config;

/**
 * Settings only the Science Arena account checks use (account.spec.ts and support/supabase.ts).
 */
export const scienceArena = {
  /**
   * Every event whose address (slug) starts with this is a hidden test event: the site leaves it
   * out of the home page and the events list (see getEvents in src/lib/data.ts), and the daily
   * test registers on it. An event's slug is made from its title, so an event titled
   * "Sitecheck test event" gets a slug like "sitecheck-test-event-2030-k3f".
   */
  testEventSlugPrefix: "sitecheck-",

  /** The Supabase project behind the site (same as NEXT_PUBLIC_SUPABASE_URL in .env.example). */
  supabaseUrl: process.env.SSA_SUPABASE_URL || "https://okcjirhsgcacghcwhene.supabase.co",

  /**
   * The Supabase publishable key. This is NOT a secret: it is the same browser-safe key that
   * every visitor's browser already downloads from the live site, and it can only do what Row
   * Level Security allows. It is here so the checker needs no extra setup.
   */
  supabaseKey: process.env.SSA_SUPABASE_KEY || "sb_publishable_Oq3sLiqILvqugOZaGhZXkA_lSfaHjwx",
};
