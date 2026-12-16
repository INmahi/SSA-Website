"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

/** Like button, view counter ping, and share. Optimistic like with rollback. */
export function ArticleActions({ id, initialLikes, title }: { id: string; initialLikes: number; title: string }) {
  const [likes, setLikes] = useState(initialLikes);
  const [liked, setLiked] = useState(false);
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [needLogin, setNeedLogin] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    const key = `ssa-viewed-${id}`;
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, "1");
      supabase.rpc("increment_view", { p_article: id }).then(() => {});
    }
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user.id ?? null;
      setUid(u);
      if (u) {
        const { data: row } = await supabase.from("article_likes").select("article_id").eq("article_id", id).eq("user_id", u).maybeSingle();
        setLiked(Boolean(row));
      }
    });
  }, [id]);

  const toggle = async () => {
    if (!uid) {
      setNeedLogin(true);
      return;
    }
    if (busy) return;
    setBusy(true);
    const next = !liked;
    setLiked(next);
    setLikes((n) => n + (next ? 1 : -1));
    const supabase = createClient();
    const { error } = next
      ? await supabase.from("article_likes").insert({ article_id: id, user_id: uid })
      : await supabase.from("article_likes").delete().eq("article_id", id).eq("user_id", uid);
    if (error) {
      setLiked(!next);
      setLikes((n) => n + (next ? -1 : 1));
    }
    setBusy(false);
  };

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        /* cancelled */
      }
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={toggle}
        aria-pressed={liked}
        disabled={uid === undefined}
        className={`flex h-10 items-center gap-2 border px-3.5 text-[14px] font-medium transition-colors ${
          liked ? "border-signal bg-signal text-white" : "border-ink hover:bg-ink hover:text-paper"
        }`}
      >
        <svg viewBox="0 0 24 24" className={`h-4 w-4 transition-transform ${liked ? "scale-110" : ""}`} fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.6h2c.7-1.4 2.2-2.6 4.3-2.6 3.7 0 5.8 3.8 4.3 7.2C19.5 16.4 12 21 12 21z" />
        </svg>
        <span className="tabular-nums">{likes}</span>
        <span className="sr-only">likes</span>
      </button>
      <button type="button" onClick={share} className="flex h-10 items-center gap-2 border border-ink px-3.5 text-[14px] font-medium hover:bg-ink hover:text-paper">
        {copied ? "Link copied" : "Share"}
      </button>
      {needLogin && (
        <p className="text-[13px] text-ink-2" role="status">
          <Link href="/auth/login" className="underline underline-offset-4 hover:text-signal">Sign in</Link> to like articles.
        </p>
      )}
    </div>
  );
}
