"use server";
import { revalidatePath } from "next/cache";
import { getViewer, isReviewer } from "@/lib/data";
import { excerptFrom, readingMinutes, slugify } from "@/lib/format";
import { sanitizeArticle } from "@/lib/sanitize";

export type ArticleInput = {
  id?: string;
  title: string;
  dek: string;
  field_id: string;
  language: "en" | "bn";
  tags: string[];
  cover_url: string | null;
  cover_alt: string;
  content_html: string;
  content_json: unknown;
};

export type SaveResult = { ok: true; id: string; status: string; savedAt: string } | { ok: false; error: string; fieldErrors?: Record<string, string> };

export async function saveArticle(input: ArticleInput, intent: "draft" | "submit"): Promise<SaveResult> {
  const { user, supabase } = await getViewer();
  if (!user) return { ok: false, error: "Your session expired. Please sign in again." };

  const title = input.title.trim().slice(0, 160);
  const html = sanitizeArticle(input.content_html ?? "");
  const text = excerptFrom(html, 100000);
  const fe: Record<string, string> = {};
  if (intent === "submit") {
    if (title.length < 6) fe.title = "Give your article a title (at least 6 characters).";
    if (!input.field_id) fe.field_id = "Choose a field.";
    if (input.dek.trim().length < 20) fe.dek = "Add a short intro (one or two sentences) for the article card.";
    if (text.split(/\s+/).length < 150) fe.body = "Articles need at least 150 words before review.";
  } else if (!title) {
    fe.title = "Add a title to save a draft.";
  }
  if (Object.keys(fe).length) return { ok: false, error: "Please fix the highlighted fields.", fieldErrors: fe };

  const row = {
    title,
    dek: input.dek.trim().slice(0, 280) || null,
    field_id: input.field_id || "science-society",
    language: input.language === "bn" ? "bn" : "en",
    tags: input.tags.map((t) => slugify(t)).filter(Boolean).slice(0, 8),
    cover_url: input.cover_url,
    cover_alt: input.cover_alt.trim().slice(0, 200) || null,
    content_html: html,
    content_json: input.content_json ?? null,
    excerpt: excerptFrom(html, 240),
    reading_minutes: readingMinutes(html),
    status: intent === "submit" ? "pending" : "draft",
  };

  if (input.id) {
    const { data, error } = await supabase.from("articles").update(row).eq("id", input.id).select("id, status, updated_at").single();
    if (error) {
      return { ok: false, error: /reviewer/i.test(error.message) ? "This article is already published, so only a reviewer can change it." : "Couldn't save. Please try again." };
    }
    revalidatePath("/magazine/me");
    return { ok: true, id: data.id, status: data.status, savedAt: data.updated_at };
  }

  const slug = `${slugify(title)}-${Math.random().toString(36).slice(2, 6)}`;
  const { data, error } = await supabase
    .from("articles")
    .insert({ ...row, slug, author_id: user.id })
    .select("id, status, updated_at")
    .single();
  if (error) return { ok: false, error: "Couldn't save. Please try again." };
  revalidatePath("/magazine/me");
  return { ok: true, id: data.id, status: data.status, savedAt: data.updated_at };
}

export async function deleteArticle(id: string) {
  const { user, supabase } = await getViewer();
  if (!user) return { ok: false, error: "Please sign in." };
  const { error } = await supabase.from("articles").delete().eq("id", id);
  if (error) return { ok: false, error: "Couldn't delete this article." };
  revalidatePath("/magazine/me");
  return { ok: true };
}

export type ReviewDecision = "publish" | "changes" | "reject" | "unpublish";

export async function reviewArticle(id: string, decision: ReviewDecision, note: string, featured: boolean) {
  const { profile, supabase } = await getViewer();
  if (!isReviewer(profile)) return { ok: false, error: "Only reviewers can do that." };
  const status = { publish: "published", changes: "changes_requested", reject: "rejected", unpublish: "draft" }[decision];
  if ((decision === "changes" || decision === "reject") && note.trim().length < 5) {
    return { ok: false, error: "Add a short note for the writer so they know what to fix." };
  }
  const { data, error } = await supabase
    .from("articles")
    .update({ status, review_note: note.trim() || null, featured: decision === "publish" ? featured : false })
    .eq("id", id)
    .select("slug")
    .single();
  if (error) return { ok: false, error: error.message };
  revalidatePath("/magazine");
  revalidatePath(`/magazine/${data.slug}`);
  revalidatePath("/");
  revalidatePath("/magazine/review");
  return { ok: true };
}
