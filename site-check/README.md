# Daily site check

An automated test that opens the live SUST Science Arena website in a real browser every morning at
**7:00 AM Bangladesh time** and checks that nothing is broken. It runs free on GitHub Actions and
**emails you only when something fails**.

## What it checks every day

1. **Every page loads.** Starting from the main pages, it follows every link and opens every public
   page (events, articles, writers...), at desktop size.
2. **No console errors or crashes** on any page (the red errors you'd see in the browser's DevTools).
3. **No broken links, images or failed requests.** Links to pages it doesn't open (admin, sign-in,
   filtered views) are still asked for a working answer. Links to other websites (mostly Facebook)
   are listed as warnings only, because those sites block robots. The check does not add article
   views: its call to the view counter is never sent to the site (`blockRequests` in the site config).
4. **Sign-in works** with a test account.
5. **Registration works for real**: the test account opens a hidden test event, presses
   "Register now", submits the form, sees it in "My events" as Confirmed, and then the
   registration is removed again so nothing piles up.
6. **Phone size**: the main pages and the test event's pages fit a phone screen (no sideways
   scrolling) and the menu button opens the menu.
7. **Screenshot comparison**: the main pages are photographed at desktop and phone size and
   compared with saved pictures. A page that still loads but looks wrong (overlapping text, a
   squashed or missing section, styles not loading) fails the check. See
   [Screenshot comparison](#screenshot-comparison) below.

Checks 4 and 5 are skipped (not failed) until you finish the one-time setup below.

## One-time setup (about 10 minutes)

You do these steps yourself because they involve a password and changes to the live database.

### 1. Add the clean-up function to the database

1. Open the Supabase dashboard for the site's project, then **SQL Editor > New query**.
2. Paste the whole of [`sql/sitecheck-cleanup.sql`](sql/sitecheck-cleanup.sql) and press **Run**.

It adds one function that lets a signed-in user delete **only their own** registrations, and
**only** on hidden test events. The file explains every line.

### 2. Make the test account

1. Sign in to the site as admin, open **Admin > Settings** and turn sign-ups **on**.
2. Open `/auth/signup` in a private window and sign up with:
   - **Full name:** `Site Check` (registration needs a name)
   - **Email:** a "plus" version of one of your Gmail addresses, e.g. `yourname+sitecheck@gmail.com`.
     Gmail delivers it to your normal inbox, but the site sees a separate, ordinary member account.
   - **Password:** a long random one. You'll paste it into GitHub in step 4.
3. Confirm the email with the link Supabase sends to your inbox.
4. Back in **Admin > Settings**, turn sign-ups **off** again.

### 3. Make the hidden test event

1. **Admin > Events > New event.**
2. **Title:** must start with `Sitecheck`, e.g. `Sitecheck test event`. The site builds the event's
   address from its title, and any event whose address starts with `sitecheck-` is hidden from the
   home page and the events list (it is still published, so the test can register on it).
3. **Date:** far in the future, e.g. 31 December 2030. **Published:** on. Save.
4. Open the event's **Registration** settings:
   - **Who can register:** SSA members
   - **Payment:** off. **Team mode:** off.
   - No opening or closing time, no capacity limit.
   - Delete all questions (the test can answer required ones, but none is simplest). Save.

If a setting is wrong, the daily run fails with a message naming exactly what to change.

### 4. Give GitHub the test account's login

In the GitHub repository: **Settings > Secrets and variables > Actions > New repository secret**.
Add two secrets:

| Name | Value |
| --- | --- |
| `SITECHECK_EMAIL` | the test account's email from step 2 |
| `SITECHECK_PASSWORD` | the test account's password from step 2 |

### 5. Try it

**Actions** tab > **Daily site check** > **Run workflow**. A full run takes about 5 to 10 minutes.

## When a run fails

- GitHub emails you that the "Daily site check" run failed, and the workflow opens (or comments on)
  an issue called **Daily site check failed**, which also emails you.
- Open the run: the failed check's message lists every problem with the page it was on.
- Download **site-check-report** under the run's **Artifacts** for screenshots and a step-by-step
  recording. Unzip it and open `playwright-report/index.html`.
- Close the issue once the site is fixed.

If a **screenshot** changed, the report shows three pictures for that page: *expected* (the saved
one), *actual* (today) and *diff* (what changed, in red). If the change is a bug, fix the site. If
you meant it (a redesign, new homepage text), refresh the screenshots as below.

Make sure GitHub can email you: on github.com, **Settings > Notifications > Actions** should have
email turned on for failed workflows (it is by default).

## Screenshot comparison

The pages in `visualPages` (in `sites/science-arena/site.config.ts`) are photographed every day at
desktop and phone size, and compared with the saved pictures in
`sites/science-arena/screenshots/desktop/` and `.../phone/`.

- **Which pages:** home, events and magazine (first screen only, since new events and articles
  change the rest), plus team, alumni, contact and sign-in (whole page).
- **What is ignored:** the hero animation and the rotating photo wheel are made invisible, the
  count-up numbers are covered with a box, animations are frozen, and up to 2% of the pixels may
  differ (font smoothing). Change `visualHide`, `visualMask` or `visualMaxDiffRatio` in the site
  config to tune this.
- **Where the saved pictures come from:** GitHub takes them on its own machines the first time the
  workflow runs and commits them to the branch. Pictures taken on your laptop would differ slightly
  (fonts), so let GitHub take them.

### Updating the screenshots

Do this after a design or content change that you **meant**, when the daily check flags it:

1. On GitHub: **Actions** > **Daily site check** > **Run workflow**.
2. Tick **Refresh the saved screenshots** and press **Run workflow**.

The run photographs every page again, commits the new pictures (the commit says `[skip netlify]`,
so the site is not redeployed) and then runs the full check against them.

On your own computer, `npm run update-screenshots` does the same, but commit those pictures only if
you are fine with small font differences causing a failed run the next morning.

## How the pieces fit together

```
.github/workflows/daily-site-check.yml   Schedule (7 AM Dhaka), installs Chrome, runs the checks,
                                         keeps the report and opens the issue when something fails.
site-check/
  package.json            The checker's own packages (Playwright, Supabase client). Separate from the
                          website, so it can never break a Netlify deploy.
  playwright.config.ts    Two runs: "desktop" (crawl, account checks, screenshots) and "phone"
                          (phone-size pass, screenshots). Also where saved screenshots are kept.
  generic/                Works on ANY website. Reads its settings from the site config.
    types.ts                What a site config contains (start pages, pages to skip, ...).
    page-watch.ts           Watches a browser tab for console errors, crashes, failed requests and
                            broken images; helpers to open, scroll and read pages.
    crawl.spec.ts           Follows every link and opens every page; checks links and images.
    phone.spec.ts           Opens the main pages at phone size; checks width and the menu.
    visual.spec.ts          Screenshot comparison of the main pages (runs at desktop and phone size).
  sites/
    index.ts                Chooses the site to check (SITE environment variable, default science-arena).
    science-arena/
      site.config.ts        Science Arena's settings for the generic checks, plus the test event prefix
                            and the (public) Supabase address and key.
      account.spec.ts       Science Arena only: sign in, register on the hidden test event, check
                            "My events", remove the registration, phone check of those pages.
      screenshots/          Saved pictures for the screenshot comparison (made by GitHub Actions).
  support/
    env.ts                  Reads the test account login from the secrets.
    supabase.ts             Finds the test event and removes the test registration, signed in as the
                            test account (only normal member rights).
  sql/
    sitecheck-cleanup.sql   The one database function the clean-up uses (setup step 1).
```

The website itself has one small related change: `getEvents()` in `src/lib/data.ts` leaves out events
whose slug starts with `sitecheck-`, and their pages tell search engines not to list them.

## Run it on your own computer

```bash
cd site-check
npm install
npx playwright install chromium
npx playwright test                      # everything (account checks skip without the login)
npm run test:public                      # only the public checks
npm run test:visual                      # only the screenshot comparison
npx playwright show-report               # open the last report in the browser
```

To include the account checks, set the login for that one command (it isn't saved anywhere):

```bash
SITECHECK_EMAIL=yourname+sitecheck@gmail.com SITECHECK_PASSWORD='...' npx playwright test
```

## Checking another website later

The `generic/` checks work on any site. To add one:

1. Copy `sites/science-arena/site.config.ts` to `sites/<new-site>/site.config.ts` and change the
   address, start pages and pages to skip.
2. Add it to the `SITES` list in `sites/index.ts`.
3. Optionally add `sites/<new-site>/*.spec.ts` files for that site's own flows (they run automatically).
4. Run with `SITE=<new-site> npx playwright test`, or set `SITE` in the workflow.
