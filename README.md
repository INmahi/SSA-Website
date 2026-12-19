# SUST Science Arena website

Club site and SSA Magazine for SUST Science Arena, Shahjalal University of Science and Technology.

Stack: Next.js (App Router) + Supabase (auth, Postgres, storage), deployed on Netlify.

## Run locally

```bash
cp .env.example .env.local   # fill in the Supabase URL and publishable key
npm install
npm run dev
```

## Notes

- Media goes through `src/lib/storage.ts`. Switching to Cloudflare R2 later means changing that one file and two env vars.
- Every internal link click starts the top progress bar; forms use `SubmitButton`, which shows a spinner while pending; routes have `loading.tsx` skeletons.
- Roles: `member`, `reviewer`, `admin` in `profiles.role`. Only admins can change roles.
- A daily automated check of the live site runs on GitHub Actions at 7 AM Bangladesh time. See `site-check/README.md`.
