import "server-only";
import { cache } from "react";
import { createClient, createPublicClient } from "./supabase/server";
import type { Article, ArticleCardData, EventItem, Field, Profile, TeamMember } from "./types";

const CARD_COLUMNS =
  "id, slug, title, dek, excerpt, cover_url, cover_alt, field_id, language, reading_minutes, like_count, view_count, published_at, featured, author:profiles!articles_author_id_fkey(id, full_name, affiliation, institution), field:fields(id, name, color)";

async function safe<T>(fn: () => Promise<T>, fallback: T, label: string): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    console.error(`[data] ${label} failed`, e);
    return fallback;
  }
}

export const getFields = cache(async (): Promise<Field[]> =>
  safe(async () => {
    const { data, error } = await createPublicClient().from("fields").select("*").order("sort");
    if (error) throw error;
    return data as Field[];
  }, [], "fields"),
);

export type ArticleQuery = {
  field?: string;
  sort?: "latest" | "popular";
  q?: string;
  limit?: number;
  offset?: number;
  authorId?: string;
  featuredFirst?: boolean;
};

export async function getPublishedArticles(query: ArticleQuery = {}) {
  const { field, sort = "latest", q, limit = 12, offset = 0, authorId } = query;
  return safe(async () => {
    let req = createPublicClient()
      .from("articles")
      .select(CARD_COLUMNS, { count: "exact" })
      .eq("status", "published");
    if (field) req = req.eq("field_id", field);
    if (authorId) req = req.eq("author_id", authorId);
    if (q) req = req.or(`title.ilike.%${q.replace(/[%,()]/g, " ")}%,excerpt.ilike.%${q.replace(/[%,()]/g, " ")}%`);
    req =
      sort === "popular"
        ? req.order("like_count", { ascending: false }).order("view_count", { ascending: false })
        : req.order("published_at", { ascending: false });
    const { data, error, count } = await req.range(offset, offset + limit - 1);
    if (error) throw error;
    return { items: data as unknown as ArticleCardData[], total: count ?? 0 };
  }, { items: [] as ArticleCardData[], total: 0 }, "articles");
}

/** Featured first, then most liked recent pieces. Used on the homepage. */
export async function getHomepageArticles(n = 3) {
  return safe(async () => {
    const { data, error } = await createPublicClient()
      .from("articles")
      .select(CARD_COLUMNS)
      .eq("status", "published")
      .order("featured", { ascending: false })
      .order("like_count", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(n);
    if (error) throw error;
    return data as unknown as ArticleCardData[];
  }, [], "homepage articles");
}

export async function getPublishedArticle(slug: string) {
  return safe(async () => {
    const { data, error } = await createPublicClient()
      .from("articles")
      .select(`${CARD_COLUMNS}, content_html, tags, status, author_id, updated_at, author_full:profiles!articles_author_id_fkey(id, full_name, affiliation, institution, department, bio, avatar_url)`)
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();
    if (error) throw error;
    return data as unknown as (Article & { author_full: Profile }) | null;
  }, null, "article");
}

/**
 * Events whose slug starts with this are hidden test events used by the daily site check
 * (site-check/ folder). They stay published, so the test can register on them, but they are
 * left out of every public list. An event's slug comes from its title, so an event titled
 * "Sitecheck test event" is hidden. Keep in sync with site-check/sites/science-arena/site.config.ts.
 */
export const HIDDEN_EVENT_PREFIX = "sitecheck-";

/** True for a hidden test event (see HIDDEN_EVENT_PREFIX). */
export const isHiddenEvent = (slug: string) => slug.startsWith(HIDDEN_EVENT_PREFIX);

export async function getEvents(limit = 100) {
  return safe(async () => {
    const { data, error } = await createPublicClient()
      .from("events")
      .select("*")
      .eq("published", true)
      .not("slug", "like", `${HIDDEN_EVENT_PREFIX}%`) // hidden test events
      .order("starts_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data as EventItem[];
  }, [], "events");
}

export async function getEvent(slug: string) {
  return safe(async () => {
    const { data, error } = await createPublicClient().from("events").select("*").eq("slug", slug).maybeSingle();
    if (error) throw error;
    return data as EventItem | null;
  }, null, "event");
}

export async function getTeam() {
  return safe(async () => {
    const { data, error } = await createPublicClient()
      .from("team_members")
      .select("*")
      .eq("active", true)
      .order("sort");
    if (error) throw error;
    return data as TeamMember[];
  }, [], "team");
}

export async function getAuthor(id: string) {
  return safe(async () => {
    const { data, error } = await createPublicClient().from("profiles").select("*").eq("id", id).maybeSingle();
    if (error) throw error;
    return data as Profile | null;
  }, null, "author");
}

/** Signed-in visitor and their profile, or nulls. Per request. */
export const getViewer = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, profile: null, supabase };
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return { user, profile: profile as Profile | null, supabase };
});

export function isReviewer(p: Profile | null | undefined) {
  return p?.role === "reviewer" || p?.role === "admin";
}

export const getHomeContent = cache(async () => {
  const { HOME_DEFAULTS, mergeContent } = await import("./content");
  return safe(async () => {
    const { data, error } = await createPublicClient().from("site_content").select("value").eq("key", "home").maybeSingle();
    if (error) throw error;
    return mergeContent(HOME_DEFAULTS, data?.value);
  }, HOME_DEFAULTS, "home content");
});

export const getAlumniContent = cache(async () => {
  const { mergeContent } = await import("./content");
  const { ALUMNI_DEFAULTS } = await import("./alumni-data");
  return safe(async () => {
    const { data, error } = await createPublicClient().from("site_content").select("value").eq("key", "alumni").maybeSingle();
    if (error) throw error;
    return mergeContent(ALUMNI_DEFAULTS, data?.value);
  }, ALUMNI_DEFAULTS, "alumni content");
});

export type SiteSettings = { signupsOpen: boolean };
export const SETTINGS_DEFAULTS: SiteSettings = { signupsOpen: false };

/** Site-wide switches (site_content "settings"). Read fresh, never cached across requests. */
export async function getSettings(): Promise<SiteSettings> {
  return safe(async () => {
    const { data, error } = await createPublicClient().from("site_content").select("value").eq("key", "settings").maybeSingle();
    if (error) throw error;
    const v = (data?.value ?? {}) as Partial<SiteSettings>;
    return { signupsOpen: typeof v.signupsOpen === "boolean" ? v.signupsOpen : SETTINGS_DEFAULTS.signupsOpen };
  }, SETTINGS_DEFAULTS, "settings");
}
