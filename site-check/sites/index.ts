/**
 * sites/index.ts
 *
 * Picks which website the checks run against.
 *
 * The SITE environment variable names a folder inside sites/. If SITE is not set, the
 * Science Arena site is used, because that is the only site configured for now.
 *
 *   SITE=science-arena npx playwright test    (same as the default)
 *
 * To add a site: create sites/<name>/site.config.ts and add one line to SITES below.
 */
import type { SiteConfig } from "../generic/types";
import scienceArena from "./science-arena/site.config";

/** Every site the checker knows about, by folder name. */
const SITES: Record<string, SiteConfig> = {
  "science-arena": scienceArena,
};

/** Folder name of the site being checked in this run. */
export const SITE_NAME = process.env.SITE || "science-arena";

/** The config of the site being checked in this run. */
export const site: SiteConfig = (() => {
  const s = SITES[SITE_NAME];
  if (!s) throw new Error(`Unknown SITE "${SITE_NAME}". Known sites: ${Object.keys(SITES).join(", ")}`);
  // BASE_URL lets you point the same checks at a preview deploy without editing the config.
  return process.env.BASE_URL ? { ...s, baseURL: process.env.BASE_URL.replace(/\/$/, "") } : s;
})();
