# Event registration: plan

Status: **v1 is built and live** (16 Dec 2026). Emails wait for the domain.

Built in v1:
- Per-event switch in Admin → Events → [event] → Registration: Off / Members only / Anyone, open and close times, seat limit.
- Form builder: short answer, paragraph, email, phone, number, date, multiple choice, checkboxes, dropdown; required or optional; reorder.
- Form banner (defaults to the event cover) and a description box for the fee and bKash number.
- Optional bKash transaction ID; those registrations start as "Payment to verify" until an admin confirms them.
- Public page `/events/[slug]/register` with its own science background, and a Register block on the event page.
- Admin table with search, status (Payment to verify / Confirmed / Attended / Cancelled), delete, and Excel download.
- Spam: honeypot field, one registration per email per event, all checks repeated in the database function `register_for_event`.

Not yet: emails (after the domain), Turnstile, copying a form from a past event, QR code for the link. Goal: replace Google Forms with registration on the SSA website, so each event page is the one place to learn about an event and sign up.

## What people will see

- Registration is **opt-in per event**. Admins switch it on only for new or ongoing events; past events never show a Register button unless an admin turns it on.
- When it's on, the event page (`/events/[slug]`) shows a **Register** button while registration is open, and the Events list and homepage show the same button on that event.
- Every form has a **direct link** to share on Facebook, Messenger or posters: `/events/[slug]/register`, for example `sciencearena.org/events/science-olympiad-2027/register` once the domain is live. Admin shows a "Copy link" button and a QR code for it.
- If someone opens the link before registration opens, after it closes, or for an event without registration, they see a clear message instead of the form.
- After submitting, the person sees a confirmation page and gets a confirmation email from SSA.
- Signed-in members can see their registrations under **My registrations** in the account menu.

## Who can register (per event)

Each event has an **Who can register** setting:

| Setting | Behaviour |
| --- | --- |
| Members only | The person must be signed in. Name and email come from their account, so they only answer the event's own questions. |
| Anyone | No account needed. The form always asks for name and email. Protected by a spam check (Cloudflare Turnstile) and rate limits. |

Other per-event settings:

- Opens at / closes at (date and time, Asia/Dhaka).
- Capacity (optional). When it fills up, either close registration or take a waitlist.
- One registration per person (by account or by email).
- Optional custom confirmation message.

## Form builder (admin)

In **Admin → Events → [event] → Registration form**, admins and reviewers build the form for that event. No code.

Field types:

- Short text, long text
- Email, phone
- Number
- Single choice (radio or dropdown), multiple choice (checkboxes)
- Date
- Institution / class / department (short text with suggestions)
- File upload (for example a payment screenshot or a submission), stored in Supabase Storage like other media
- Section heading / help text (display only)

For each field: label, help text, required or optional, and options for choice fields. Fields can be reordered, and a form can be copied from a past event so admins don't start from scratch.

Once the first registration arrives, edits that would break existing answers (deleting a field, changing its type) show a warning. Old answers are kept with the field as it was.

## Managing registrations (admin)

- A table of registrations per event, with search and filters.
- Download as CSV or Excel for the organising team.
- Mark people as attended (for check-in at the door, works on a phone).
- Cancel or move people off a waitlist.
- Email everyone registered for an event (uses the email setup below).

## Data model (Supabase)

```
events                       existing table, plus:
  registration_mode          'off' | 'members' | 'anyone'
  registration_opens_at      timestamptz
  registration_closes_at     timestamptz
  capacity                   int, null = unlimited
  waitlist                   boolean

event_forms
  event_id                   -> events.id (one form per event)
  fields                     jsonb: [{ id, type, label, help, required, options[] }]
  updated_by, updated_at

event_registrations
  id
  event_id                   -> events.id
  user_id                    -> auth.users, null for guests
  name, email                always stored (copied from the profile for members)
  answers                    jsonb: { fieldId: value }
  status                     'confirmed' | 'waitlist' | 'cancelled' | 'attended'
  created_at
  unique (event_id, user_id) and unique (event_id, lower(email))
```

Row-level security:

- Anyone can read an event's form if registration is open.
- Inserts go through a server action (not directly from the browser) that checks the mode, the dates, capacity, duplicates and the spam check.
- A person can read their own registrations. Reviewers and admins can read and update all registrations.

Answers live in one `jsonb` column, so every event can have different questions without changing the database.

## Spam protection

- **New accounts are paused for now.** Admin → Settings has a switch to turn sign-ups back on. In Supabase, "Allow new users to sign up" is also off; turn both on together when you reopen accounts.
- "Anyone" forms use Cloudflare Turnstile (free, no puzzles for real people) plus a limit per IP and per email.
- Members-only events need no spam check.

## Professional emails

Right now Supabase sends the account emails from its own shared address with its default text. That's why they look unprofessional, and Supabase's built-in sender is also limited to a few emails per hour, so it isn't meant for real use.

Recommended fix:

1. **Get a domain for SSA.** Likely `sciencearena.org` (not final, so nothing is configured yet). The website moves to it too; Netlify keeps hosting the site for free.
2. **Use an email service** to send from that domain. Recommended: **Resend** (free for 3,000 emails a month, 100 a day). Brevo or Amazon SES are fine alternatives.
3. **Verify the domain** in Resend by adding the DNS records it gives (SPF, DKIM). This stops emails from landing in spam.
4. **Connect it to Supabase**: Authentication → Emails → SMTP settings, with the sender `SUST Science Arena <no-reply@your-domain>`. From then on, confirmation and password-reset emails come from SSA.
5. **Rewrite the email templates** in Supabase (Authentication → Emails → Templates) with SSA's logo, colours and wording, and the website's address in links.
6. **Registration emails** (confirmation, reminder a day before, updates) are sent by the website through the same Resend account, with matching templates kept in the repo.

Until there's a domain, emails can only come from Supabase's sender or a personal Gmail, and neither looks professional. Getting the domain is the first step.

What the domain does and doesn't need:

- **No email hosting or mailbox is needed** to *send* (no Google Workspace etc.). A sending service like Resend sends as `no-reply@sciencearena.org` once the domain's DNS records are added.
- A sending service is still needed, because the domain alone can't send mail. Resend's free tier covers SSA's volume.
- If SSA later wants to *receive* mail at that address (for example `contact@sciencearena.org`), free forwarding to an existing Gmail (Cloudflare Email Routing or the registrar's forwarding) is enough.

## Build order

1. Database tables and policies; per-event registration settings in Admin → Events.
2. Form builder in admin.
3. Public registration page, members-only mode first.
4. Registrations table, CSV export, check-in.
5. "Anyone" mode with Turnstile and rate limits.
6. Branded emails (after the domain and Resend are set up).
7. Waitlist and reminders.
