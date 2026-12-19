/**
 * support/env.ts
 *
 * Reads the test account login from environment variables.
 *
 * On GitHub Actions these come from the repository's Actions secrets (the workflow passes them
 * in). On your own computer you can set them for one run:
 *
 *   SITECHECK_EMAIL=you+sitecheck@gmail.com SITECHECK_PASSWORD='...' npx playwright test
 *
 * The password is never written to a file, a log or the report by this code.
 */

export type AccountLogin = { email: string; password: string };

/** The test account login, or null when the secrets are not set (the account checks then skip). */
export function accountLogin(): AccountLogin | null {
  const email = process.env.SITECHECK_EMAIL?.trim();
  const password = process.env.SITECHECK_PASSWORD;
  return email && password ? { email, password } : null;
}

/** Optional: the exact slug of the test event, if you ever keep more than one. */
export const pinnedEventSlug = process.env.SITECHECK_EVENT_SLUG?.trim() || null;
