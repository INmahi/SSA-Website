# CLAUDE.md: SUST Science Arena website

Guide for AI coding agents and developers. Read this first, then open only the files the task needs.

@AGENTS.md

## What this is

The website of **SUST Science Arena (SSA)**, the student science club of Shahjalal University of Science and Technology, Sylhet, Bangladesh. It has three parts:

1. **Club site**: home, events (with online registration and teams), executive committee, alumni, contact.
2. **SSA Magazine**: anyone with an account writes science articles; a reviewer or admin approves them before they go public.
3. **Admin panel** at `/admin`: a CMS so non-technical committee members can edit homepage text and images, events, registration forms, the committee list, alumni, messages, and user roles without code.

Live: https://sust-science-arena.netlify.app (a custom domain is planned).

## Stack

| Layer | What | Notes |
| --- | --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript | **Newer than most training data.** Read `node_modules/next/dist/docs/` before using an API you are unsure of. `cacheComponents` is OFF: pages use classic ISR (`export const revalidate`). Middleware is called **proxy** here (`src/proxy.ts`). |
| Styling | Tailwind CSS v4 | No `tailwind.config`: design tokens are in `@theme` inside `src/app/globals.css`. |
| Backend | Supabase: Postgres, Auth, Storage, one Edge Function | Project ref `okcjirhsgcacghcwhene`, region ap-south-1. No service-role key in the app: everything runs as the visitor, and Row Level Security plus `SECURITY DEFINER` functions enforce permissions. |
| Rich text | Tiptap 3 (editor), `sanitize-html` (server-side cleaning) | |
| Excel export | `exceljs` | Registration downloads. |
| Hosting | Netlify | Auto-deploys every push to `main`. Build: `npm run build`, Node 22 (`netlify.toml`). |

## Commands

```bash
cp .env.example .env.local   # fill in the Supabase URL and publishable key
npm install
npm run dev                  # http://localhost:3000
npm run build                # what Netlify runs; use it to type-check before pushing
npm run lint
npx tsx scripts/build-plates.tsx   # only after editing science-plates.tsx: regenerates public/plates/*.svg
```

There are no unit tests. Verify with `npm run build` and by clicking through the affected pages.

A daily end-to-end check of the **live** site lives in `site-check/` (Playwright, its own `package.json`, kept out of the Next.js build). It runs at 7 AM Dhaka on GitHub Actions (`.github/workflows/daily-site-check.yml`): crawls every public page for console errors, broken links/images and failed requests, signs in with a test account, does a real registration on a hidden test event and removes it again, does a phone-size pass, and compares screenshots of the main pages with saved baselines (`site-check/sites/science-arena/screenshots/`; after an intended design change, refresh them with the workflow's "Refresh the saved screenshots" option). See `site-check/README.md`. If you rename pages, change the login form, the registration form or "My events", update `site-check/sites/science-arena/account.spec.ts` too.

Environment variables (`.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (the publishable key, safe in the browser), `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_MEDIA_DRIVER` (`supabase` or later `r2`), `NEXT_PUBLIC_MEDIA_BASE_URL`. Never commit `.env.local` or any secret key.

## Folder map

```
src/
  proxy.ts                 Refreshes the Supabase session cookie on routes that need login; also
                           forwards stray "/?code=" auth links to /auth/callback.
  app/
    layout.tsx             Root: fonts (Archivo, Newsreader, IBM Plex Mono, Hind Siliguri for Bangla),
                           metadata, global progress bar, scroll-reveal observer.
    globals.css            Design tokens (@theme) and global CSS (reveal animations, prose, etc).
    error.tsx, not-found.tsx
    (site)/                Club site, wrapped by components/site/header + footer
      page.tsx             HOMEPAGE (hero, what we do, events, magazine, people, contact sections)
      events/page.tsx      Events archive as a scrolling timeline
      events/[slug]/page.tsx          One event
      events/[slug]/register/page.tsx Public registration form (dynamic)
      dashboard/page.tsx   "My events": the user's registrations, team panel, guest-account notice
      team/page.tsx        Executive committee, grouped by wing
      alumni/page.tsx      Previous committees (from site_content "alumni")
      contact/page.tsx     Contact form -> contact_messages
    (mag)/                 Magazine + auth, wrapped by components/magazine/mag-header
      magazine/page.tsx            Feed with field filter, sort, search
      magazine/[slug]/page.tsx     Article
      magazine/write/, write/[id]/ Editor (new / edit)
      magazine/me/                 My articles
      magazine/review/, review/[id]/ Reviewer queue and review screen
      magazine/writers/[id]/       Author profile
      auth/login, auth/signup, auth/callback (route.ts exchanges the email code for a session)
    (admin)/admin/         Admin panel. layout.tsx blocks anyone who is not reviewer/admin.
      page.tsx             Overview
      content/             Homepage text and images (admin only)
      events/, events/[id]/                 Event list and editor
      events/[id]/registration/             Registration settings, form builder, registrations table
      events/[id]/registration/export/route.ts  Excel download
      team/                Committee members
      alumni/              Alumni committees (admin only)
      messages/            Contact messages (admin only)
      users/               People and roles (admin only)
      settings/            Site switches, e.g. sign-ups open/closed (admin only)

    *-actions.ts           ALL WRITES go through these Server Actions ("use server"):
      actions.ts               sendContact
      auth-actions.ts          signIn, signUp
      article-actions.ts       saveArticle (draft/submit), deleteArticle, reviewArticle
      admin-actions.ts         saveSiteContent, saveEvent, deleteEvent, saveMember, deleteMember,
                               setMessageHandled, setUserRole. staff()/staff(true) checks the role.
      registration-actions.ts  submitRegistration (calls RPC register_for_event),
                               saveRegistrationSettings, setRegistrationStatus, deleteRegistration;
                               calls the provision-participant Edge Function on confirm
      team-actions.ts          createTeam, joinTeam, leaveTeam, removeTeamMember (all RPCs)

  components/
    site/       header, footer, page-head, contact-form
    home/       homepage pieces: field-lines (hero canvas animation), hero-wheel (photo wheel),
                expanding-cards ("What we do"), science-plates (line-drawn SVG backgrounds/covers),
                count-up, topic-icon, section-deck
    events/     registration-form, timeline-curve (events page curve), category-select,
                copy-number (tap to copy bKash number), reg-solar (registration background)
    dashboard/  team-panel (create/join/leave team, team code)
    magazine/   editor (Tiptap), article-card, cover, feed-controls, review-panel,
                article-actions (like/view/share), auth-forms, user-menu, mag-header, ...
    admin/      content-editor (renders a form from any defaults object), event-form,
                registration-builder, registration-table, team-manager, image-upload,
                signup-toggle, small-actions, admin-nav, admin-head
    auth/       code-login (email one-time code sign-in for existing accounts)
    brand/      marks.tsx: PLACEHOLDER logos drawn in code. Replace with real logo files.
    ui/         button (SubmitButton with pending spinner), button-class, field, password-input
                (show/hide toggle with the torch-beam reveal; use it for every password field),
                pending-link, progress (top bar; startProgress/doneProgress), reveal

  lib/
    data.ts          ALL READS: getEvents, getEvent, getTeam, getPublishedArticles, getViewer
                     (user + profile + client), isReviewer, getHomeContent, getAlumniContent, getSettings
    content.ts       HOME_DEFAULTS (every editable homepage text/image) + mergeContent()
    alumni-data.ts   ALUMNI_DEFAULTS + parser for the members text
    registration.ts  Registration field types, regState(), status labels, DB error-code -> text
    types.ts         Shared types, roles, affiliations, EVENT_CATEGORIES
    storage.ts       Media adapter: mediaUrl(), uploadMedia(), validateImage(). Only place that knows
                     about Supabase Storage, so moving to Cloudflare R2 means editing this file.
    sanitize.ts      Article HTML allow-list (run on the server before saving)
    format.ts        Dates (Asia/Dhaka), slugify, reading time, excerpts, initials
    bd-geo.ts        Bangladesh divisions -> districts (signup)
    supabase/        client.ts (browser), server.ts (createClient with cookies; createPublicClient
                     for cacheable anonymous reads), proxy.ts (session refresh), env.ts

docs/event-registration.md   Plan and status of event registration, emails, spam protection
site-check/                  Daily Playwright check of the live site (see site-check/README.md)
.github/workflows/daily-site-check.yml   Runs site-check every day at 7 AM Dhaka
scripts/build-plates.tsx     Regenerates public/plates/*.svg
public/plates/               Static SVG science plates
```

## How data flows

- **Reads**: Server Components call helpers in `src/lib/data.ts`. Public pages use `createPublicClient()` (no cookies) so they stay static and are re-generated by ISR (`revalidate = 300` or `600`). Pages that depend on the visitor (`dashboard`, `register`, admin, write/review) use `getViewer()` and are dynamic.
- **Writes**: client components call Server Actions in `src/app/*-actions.ts`. Each action checks the role, writes with the visitor's session (RLS applies), then calls `revalidatePath()` for the pages that show that data. **If you add a write, add the matching `revalidatePath`** or the public page stays stale until ISR expires.
- **Risky logic lives in Postgres**: registration, teams and counters are `SECURITY DEFINER` functions so the rules cannot be skipped from the browser. The app maps their error codes (`REG_FULL`, `TEAM_CODE`, ...) to friendly text in `lib/registration.ts` and `team-actions.ts`. When you add a new error code in SQL, add its text there too.
- **Media**: always store the storage key (e.g. `fb-import/events/123.jpg` or `<userId>/uploads/x.jpg`) or URL, and display through `mediaUrl()`. Upload through `uploadMedia()` / `components/admin/image-upload.tsx`. Bucket: `media` (public read; users write under their own id folder).

## Database (Supabase, schema `public`)

The schema is **not** stored in this repo; it lives in the Supabase project (inspect with the Supabase dashboard, CLI or MCP `list_tables`). RLS is enabled on every table.

| Table | Purpose |
| --- | --- |
| `profiles` | One per auth user: name, affiliation, institution, division/district, bio, avatar, `role` (`member`/`reviewer`/`admin`), `is_guest`, `guest_expires_at`. |
| `fields` | The 24 science fields for magazine filtering (id, name, Bangla name, colour). |
| `articles` | Magazine articles: content (JSON + sanitized HTML), `status` (`draft`, `pending`, `changes_requested`, `published`, `rejected`), featured, counts, reviewer note. |
| `article_likes` | One row per user per article; a trigger keeps `articles.like_count` in sync. |
| `events` | Events (an event whose slug starts with `sitecheck-` is a hidden test event, left out of public lists by `getEvents`) plus registration settings: `reg_mode` (`off`/`members`/`anyone`), open/close times, capacity, intro, `reg_fields` (jsonb form definition), `reg_payment` (bKash txid), `reg_banner`, `team_mode`, `team_min`/`team_max`, guest-account settings. |
| `event_registrations` | Answers (jsonb), `status` (`pending`/`confirmed`/`attended`/`cancelled`), txid, `team_id`, `user_id` (may be a guest account). |
| `event_teams` | Teams per event with a 7-character join `code` and a leader. |
| `team_members` | Executive committee shown on `/team` (name, role, wing group, photo, sort, active). |
| `contact_messages` | Contact form inbox. |
| `site_content` | CMS key/value jsonb. Keys: `home` (merged over `HOME_DEFAULTS`), `alumni` (over `ALUMNI_DEFAULTS`), `settings` (`signupsOpen`). |

Key functions and triggers:
- `handle_new_user` (trigger on `auth.users`): creates the profile; the configured admin email gets `role = admin`.
- `guard_profile_update` / `profiles_guard`: only admins can change roles.
- `guard_article_insert` / `guard_article_update`: authors can only set `draft`/`pending`, cannot edit a published article, and cannot change author/featured/reviewer fields; only reviewers publish.
- `is_admin()`, `is_reviewer()`: used by RLS policies.
- `register_for_event(...)`: every registration check (mode, dates, capacity, required answers, duplicates, txid).
- `create_team`, `join_team`, `leave_team`, `remove_team_member`, `my_team`, `my_confirmed_reg`, `gen_team_code`.
- `increment_view`, `sync_like_count`.
- `sitecheck_clear_my_registrations()`: lets a signed-in user delete their own registrations on hidden test events only (slug `sitecheck-%`); used by the daily site check. Source: `site-check/sql/sitecheck-cleanup.sql`.
- `purge_expired_guests()`: run nightly by pg_cron (`purge-expired-guests`, 03:15 UTC); deletes temporary guest accounts after their events' delete date.
- Edge Function `provision-participant`: on confirmation, links a registration to an account, creating a temporary guest account if needed. (`tmp-photo-import` is an old stub and can be deleted.)

**Changing the schema**: apply SQL as a migration in Supabase (never edit production by hand without telling the owner), keep RLS on, put multi-step rules in a `SECURITY DEFINER` function with `set search_path = public`, then update `lib/types.ts` and the matching action/read helper. Run Supabase's security advisor afterwards.

## Where to edit what

| I want to change... | Edit |
| --- | --- |
| Homepage wording, photos, cards (content only) | Nothing in code: Admin → Homepage text. Defaults are in `lib/content.ts`. |
| Add a new editable homepage field | Add it to `HOME_DEFAULTS` in `lib/content.ts` (the admin form picks it up automatically), then use it in `app/(site)/page.tsx`. |
| Homepage layout or a section | `app/(site)/page.tsx` and `components/home/*` |
| Hero animation / photo wheel | `components/home/field-lines.tsx`, `components/home/hero-wheel.tsx` |
| Header nav, logo lockup | `components/site/header.tsx` (club), `components/magazine/mag-header.tsx` (magazine), logos in `components/brand/marks.tsx` |
| Footer | `components/site/footer.tsx` |
| Colours, fonts, global animations | `app/globals.css` (`@theme`), fonts in `app/layout.tsx` |
| Events list / timeline | `app/(site)/events/page.tsx`, `components/events/timeline-curve.tsx` |
| Event page | `app/(site)/events/[slug]/page.tsx` |
| Event categories | `EVENT_CATEGORIES` in `lib/types.ts` |
| Registration form (public) | `components/events/registration-form.tsx`, `app/(site)/events/[slug]/register/page.tsx` |
| Registration field types / statuses / error text | `lib/registration.ts` (+ `register_for_event` in SQL) |
| Registration admin (settings, builder, table, export) | `components/admin/registration-builder.tsx`, `registration-table.tsx`, `app/(admin)/admin/events/[id]/registration/*`, `app/registration-actions.ts` |
| Teams | `components/dashboard/team-panel.tsx`, `app/team-actions.ts`, team SQL functions |
| "My events" dashboard / guest accounts | `app/(site)/dashboard/page.tsx` |
| Committee page | `app/(site)/team/page.tsx` (grouping by wing), admin in `components/admin/team-manager.tsx` |
| Alumni | `lib/alumni-data.ts`, `app/(site)/alumni/page.tsx` |
| Magazine feed / article / editor / review | `app/(mag)/magazine/*`, `components/magazine/*`, `app/article-actions.ts`; allowed HTML in `lib/sanitize.ts` |
| Login / signup / sign-in by code | `app/(mag)/auth/*`, `components/magazine/auth-forms.tsx`, `components/ui/password-input.tsx`, `components/auth/code-login.tsx`, `app/auth-actions.ts`, divisions in `lib/bd-geo.ts` |
| Admin menu / new admin page | `components/admin/admin-nav.tsx` + a folder under `app/(admin)/admin/` (the layout already blocks non-staff; check `admin` role in the page/action if it is admin-only) |
| Who can do what | RLS policies and guard triggers in Supabase, plus `staff()` in `app/admin-actions.ts` |
| Which routes refresh the session | `matcher` in `src/proxy.ts` |
| Media storage provider | `lib/storage.ts` and `next.config.ts` (`images.remotePatterns`) |

## Conventions and rules

- **Roles**: `member` (default), `reviewer` (reviews articles, edits events and committee), `admin` (everything, including homepage text, users, messages, settings). Check permissions in the server action *and* rely on RLS; never trust the client.
- **Loading feedback on every click** is a hard requirement: internal links start the top progress bar automatically; forms use `SubmitButton` (`components/ui/button.tsx`); every route folder that fetches data has a `loading.tsx` skeleton. Keep this when adding pages.
- **Design**: light theme, editorial / Swiss style: warm paper (`paper`), ink, one blue accent (`signal` #0a6cc9, `signal-deep`), navy (`cobalt`). Hairlines and type, no generic templated look. The owner dislikes dotted/halftone visuals and filler captions such as "02 / What we do". Use plain, clear section titles.
- **Scroll reveal**: add `data-reveal` to an element and it animates in (`components/ui/reveal.tsx` + CSS in `globals.css`). Respect `prefers-reduced-motion`.
- **Time zone**: Bangladesh, Asia/Dhaka (UTC+6, no DST). Use helpers in `lib/format.ts`; `datetime-local` inputs in admin assume Dhaka time.
- **Bangla text** must render: keep the Hind Siliguri font in the font stacks.
- **No secrets in code** and no personal phone numbers or private emails in the repo or on the site.
- **Git**: `main` deploys to production. Do not add any AI co-author line or AI attribution to commits or PRs (owner's rule).
- After visible changes, run `npm run build` before pushing; Netlify fails the deploy on type errors.

## Planned work (do in this order)

The owner's agreed task list. Tick items off here (or remove them) as they ship.

1. **Second team-registration mode.** Keep the current flow (each member registers and pays, then joins with the 7-character team code) and add "leader registers the whole team": the leader enters every member's details, pays once, and the team is created. Admins choose per event which mode(s) are allowed (possibly both). Both modes need a strict, secure database design (RLS, `SECURITY DEFINER` functions, no trust in the client).
2. **Hold-to-confirm buttons.** Replace click-to-submit with a button that fills left to right while held and is clearly labelled "hold", on: event registration submit, login, signup, and admin-panel confirm actions.
3. **Landscape registration banner.** Change the registration form banner from square to a landscape shape.
4. **Final logo and header lockup.** Add the final SSA logo when the owner provides it (replace the placeholders in `components/brand/marks.tsx`). Replace the "SUST Science Arena / Shahjalal University" lockup in the header with a small "SUST" on top and "Science Arena" beneath, at the current size.
5. **Featured events on the home page.** Admins pick which events appear in the homepage events section.
6. **Team page redesign.** Show a photo for every current Executive Committee member, laid out attractively (the page currently lists names only).
7. **Security audit and event-day readiness** (after the team work is done). Full audit of the site, plus readiness for 200-500 concurrent users: custom SMTP (Resend) on the SSA domain with branded emails, Cloudflare in front of the domain (DDoS, WAF, rate limits), Cloudflare Turnstile captcha on login, signup and registration, tighter Supabase auth rate limits, a check of Supabase plan limits, and a load test before a real event.
8. **Pre-launch cleanup.** Delete the test event(s) and test registrations, the sample users (`@ssa.invalid` emails, names ending "(sample)") and the sample articles (slugs ending `-sample`). **Keep** the hidden daily-check event (slug starting `sitecheck-`) and its "Site Check" test account: the daily site check needs them.

## Other known gaps

- Emails still come from Supabase's default sender until item 7 (see `docs/event-registration.md`).
- The database schema should eventually be exported into this repo (e.g. `supabase/migrations/`) so it is versioned with the code.
