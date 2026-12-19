-- supabase/fixes/2026-12-19-article-counters.sql
--
-- WHAT THIS FIXES
--   The magazine's view counter and like button are broken for everyone who isn't a reviewer
--   or admin. The daily site check found it: every article page gets a 400 error from
--   rpc/increment_view.
--
-- WHY IT BREAKS
--   increment_view() and sync_like_count() add 1 to articles.view_count / like_count. That UPDATE
--   fires the guard trigger guard_article_update(), which (correctly) stops non-reviewers from
--   changing a published article, so it raises "Published articles can only be changed by a
--   reviewer" and the whole request fails. For likes, the like itself is rolled back too.
--
-- THE FIX
--   The two counter functions set a flag for the length of their own UPDATE, and the guard lets
--   an update through when that flag is on. Visitors can't set the flag themselves: it can only
--   be set from SQL running inside the database, and the API doesn't expose set_config().
--   Everything else the guard protects stays exactly as it is.
--
-- HOW TO RUN
--   Supabase dashboard > SQL Editor > New query > paste this whole file > Run. Safe to run again.
--   Existing permissions on the functions are kept (create or replace keeps grants).

-- 1. The guard: skip its checks only while a counter function is updating.
create or replace function public.guard_article_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  -- Counter updates from increment_view() / sync_like_count() (see below). Only the counts
  -- change in those updates, so there is nothing to guard.
  if current_setting('ssa.counter_update', true) = 'on' then
    return new;
  end if;

  new.updated_at := now();
  if public.is_reviewer() then
    if new.status = 'published' and old.status <> 'published' then
      new.published_at := coalesce(new.published_at, now());
      new.reviewer_id := auth.uid();
    end if;
    return new;
  end if;
  -- authors
  if new.status not in ('draft','pending') then
    raise exception 'Only reviewers can set status %', new.status;
  end if;
  if old.status = 'published' then
    raise exception 'Published articles can only be changed by a reviewer';
  end if;
  new.author_id := old.author_id;
  new.featured := old.featured;
  new.view_count := old.view_count;
  new.like_count := old.like_count;
  new.reviewer_id := old.reviewer_id;
  new.review_note := old.review_note;
  new.published_at := old.published_at;
  if new.status = 'pending' and old.status <> 'pending' then
    new.submitted_at := now();
  end if;
  return new;
end $function$;

-- 2. View counter: same as before, wrapped in the flag. (Was "language sql"; plpgsql is needed
--    to set the flag around the update.)
create or replace function public.increment_view(p_article uuid)
returns void
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform set_config('ssa.counter_update', 'on', true);  -- true = this transaction only
  update public.articles set view_count = view_count + 1 where id = p_article and status = 'published';
  perform set_config('ssa.counter_update', 'off', true);
end $function$;

-- 3. Like counter (trigger on article_likes): same as before, wrapped in the flag.
create or replace function public.sync_like_count()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
begin
  perform set_config('ssa.counter_update', 'on', true);
  if tg_op = 'INSERT' then
    update public.articles set like_count = like_count + 1 where id = new.article_id;
  else
    update public.articles set like_count = greatest(like_count - 1, 0) where id = old.article_id;
  end if;
  perform set_config('ssa.counter_update', 'off', true);
  return null;
end $function$;
