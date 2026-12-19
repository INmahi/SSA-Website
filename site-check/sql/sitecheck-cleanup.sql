-- site-check/sql/sitecheck-cleanup.sql
--
-- WHAT THIS IS
--   One small database function the daily site check needs. Run this file ONCE:
--   Supabase dashboard > SQL Editor > New query > paste this whole file > Run.
--   Running it again is safe (it replaces the function with the same one).
--
-- WHY IT'S NEEDED
--   Each day the check registers its test account on the hidden test event, then removes that
--   registration so nothing piles up. Normal members can't delete registrations (only
--   reviewers and admins can, under Row Level Security), and giving the test account a staff
--   role would give a stored password far more power than it needs. This function allows
--   exactly one extra thing instead.
--
-- WHAT IT ALLOWS (and nothing more)
--   A signed-in user can delete THEIR OWN registrations, and ONLY on events whose slug starts
--   with "sitecheck-" (the hidden test events). It returns how many rows it deleted.
--   Real events can never match: their slugs come from their titles, so only an event whose
--   title starts with "Sitecheck" gets that prefix.

create or replace function public.sitecheck_clear_my_registrations()
returns integer
language plpgsql
security definer             -- runs with the owner's rights, so it can delete past RLS...
set search_path = public     -- ...which is why the search path is pinned (Supabase advice)
as $$
declare
  removed int;
begin
  -- Must be signed in: auth.uid() is the caller's user id, null for anonymous visitors.
  if auth.uid() is null then
    raise exception 'SITECHECK_SIGN_IN';
  end if;

  with gone as (
    delete from public.event_registrations r
    using public.events e
    where r.event_id = e.id
      and e.slug like 'sitecheck-%'   -- hidden test events only
      and r.user_id = auth.uid()      -- the caller's own registrations only
    returning r.id
  )
  select count(*) into removed from gone;

  return removed;
end;
$$;

-- Only signed-in users may call it; anonymous visitors may not.
revoke all on function public.sitecheck_clear_my_registrations() from public, anon;
grant execute on function public.sitecheck_clear_my_registrations() to authenticated;
