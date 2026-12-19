/**
 * support/supabase.ts
 *
 * Talks to the Science Arena database (Supabase) directly, outside the browser, for the two
 * things the website's pages can't do for a normal member:
 *
 *   1. find the hidden test event (its title, slug and registration settings), and
 *   2. remove the test account's registration on that event after each run, so nothing piles up.
 *
 * It signs in AS THE TEST ACCOUNT with the publishable key, so it has exactly the rights a
 * normal member has. The removal uses one small database function,
 * sitecheck_clear_my_registrations(), that you add once with sql/sitecheck-cleanup.sql.
 * That function only ever deletes the caller's own registrations, and only on events whose
 * slug starts with "sitecheck-".
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { scienceArena } from "../sites/science-arena/site.config";
import { pinnedEventSlug, type AccountLogin } from "./env";

/** The fields of the test event the checks need. */
export type TestEvent = {
  id: string;
  slug: string;
  title: string;
  published: boolean;
  reg_mode: "off" | "members" | "anyone";
  reg_payment: boolean;
  reg_opens_at: string | null;
  reg_closes_at: string | null;
  team_mode: boolean;
};

/** Signs in to Supabase as the test account and returns a client that acts as that account. */
export async function signInToDatabase(login: AccountLogin): Promise<SupabaseClient> {
  const db = createClient(scienceArena.supabaseUrl, scienceArena.supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await db.auth.signInWithPassword(login);
  if (error) {
    throw new Error(
      `The test account could not sign in (${error.message}). Check the SITECHECK_EMAIL and ` +
        `SITECHECK_PASSWORD secrets, and that the account's email is confirmed.`,
    );
  }
  return db;
}

/**
 * Finds the hidden test event and checks its settings are what the registration test needs.
 * Throws a plain-English error that says exactly what to fix in the admin panel.
 */
export async function findTestEvent(db: SupabaseClient): Promise<TestEvent> {
  let query = db
    .from("events")
    .select("id, slug, title, published, reg_mode, reg_payment, reg_opens_at, reg_closes_at, team_mode")
    .like("slug", `${scienceArena.testEventSlugPrefix}%`);
  if (pinnedEventSlug) query = query.eq("slug", pinnedEventSlug);
  const { data, error } = await query.order("slug");
  if (error) throw new Error(`Could not read events: ${error.message}`);

  const events = (data ?? []) as TestEvent[];
  if (!events.length) {
    throw new Error(
      `No hidden test event found. In Admin > Events, create an event whose title starts with ` +
        `"Sitecheck" (its address then starts with "${scienceArena.testEventSlugPrefix}") and make sure "Published" is on. See site-check/README.md.`,
    );
  }
  const e = events[0];

  // Each of these would make the daily registration fail for a reason that isn't a site bug.
  const fixes: string[] = [];
  if (!e.published) fixes.push(`turn "Published" on (it stays hidden from lists anyway)`);
  if (e.reg_mode !== "members") fixes.push(`set "Who can register" to SSA members`);
  if (e.reg_payment) fixes.push(`turn the bKash payment off`);
  if (e.team_mode) fixes.push(`turn team mode off`);
  if (e.reg_opens_at && Date.parse(e.reg_opens_at) > Date.now()) fixes.push(`clear the registration opening time`);
  if (e.reg_closes_at && Date.parse(e.reg_closes_at) < Date.now()) fixes.push(`clear or move the registration closing time`);
  if (fixes.length) throw new Error(`The test event "${e.title}" needs these settings: ${fixes.join("; ")}.`);

  return e;
}

/**
 * Deletes the test account's registrations on hidden test events and returns how many were
 * deleted. Called before the test (to clear anything a crashed run left behind) and after it.
 */
export async function clearMyTestRegistrations(db: SupabaseClient): Promise<number> {
  const { data, error } = await db.rpc("sitecheck_clear_my_registrations");
  if (error) {
    if (/could not find the function|does not exist/i.test(error.message)) {
      throw new Error(
        `The clean-up function is missing from the database. Run site-check/sql/sitecheck-cleanup.sql ` +
          `once in the Supabase SQL Editor (see site-check/README.md).`,
      );
    }
    throw new Error(`Could not remove the test registration: ${error.message}`);
  }
  return Number(data ?? 0);
}
