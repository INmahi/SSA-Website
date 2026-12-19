import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonClass } from "@/components/ui/button-class";
import { DeleteArticleButton } from "@/components/magazine/delete-button";
import { getViewer, isReviewer } from "@/lib/data";
import { formatDate } from "@/lib/format";
import type { ArticleStatus } from "@/lib/types";

export const metadata: Metadata = { title: "My articles", robots: { index: false } };

const LABEL: Record<ArticleStatus, [string, string]> = {
  draft: ["Draft", "bg-paper-2 text-ink"],
  pending: ["In review", "bg-cobalt text-white"],
  changes_requested: ["Changes requested", "bg-warn text-white"],
  published: ["Published", "bg-ok text-white"],
  rejected: ["Not accepted", "bg-signal text-white"],
};

export default async function MyArticles({ searchParams }: { searchParams: Promise<{ submitted?: string; welcome?: string }> }) {
  const { submitted, welcome } = await searchParams;
  const { user, profile, supabase } = await getViewer();
  if (!user) redirect("/auth/login?next=/magazine/me");
  const { data } = await supabase
    .from("articles")
    .select("id, slug, title, status, review_note, updated_at, published_at, view_count, like_count, field:fields(name, color)")
    .eq("author_id", user.id)
    .order("updated_at", { ascending: false });
  const rows = (data ?? []) as unknown as {
    id: string; slug: string; title: string; status: ArticleStatus; review_note: string | null; updated_at: string;
    published_at: string | null; view_count: number; like_count: number; field: { name: string; color: string } | null;
  }[];

  return (
    <main className="mx-auto max-w-[1100px] px-5 pb-24 pt-10 md:px-10">
      {welcome && (
        <div className="mb-8 border-l-4 border-ok bg-card p-4 text-[15px]" role="status">
          <strong>Your account is ready and you&apos;re signed in.</strong> This is your account page: your articles and their review status show up here. Use the menu at the top right for your profile and to sign out.
        </div>
      )}
      {submitted && (
        <div className="mb-8 border-l-4 border-ok bg-card p-4 text-[15px]" role="status">
          Submitted. A reviewer will read it soon. You&apos;ll see the decision here.
        </div>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-4 border-ink pb-4">
        <div>
          <p className="eyebrow">{profile?.full_name}</p>
          <h1 className="display mt-2 text-5xl md:text-7xl">My articles.</h1>
        </div>
        <div className="flex gap-2">
          {isReviewer(profile) && <Link href="/magazine/review" className={buttonClass("ghost", "h-10")}>Review queue</Link>}
          <Link href="/magazine/write" className={buttonClass("primary", "h-10")}>New article</Link>
        </div>
      </div>
      {rows.length === 0 ? (
        <div className="py-20 text-center">
          <p className="headline text-3xl">No articles yet.</p>
          <p className="mt-3 text-ink-2">Pick a field you know well and start writing.</p>
          <Link href="/magazine/write" className={buttonClass("ink", "mt-6")}>Write your first article</Link>
        </div>
      ) : (
        <ul>
          {rows.map((r) => (
            <li key={r.id} className="grid gap-3 border-b border-line py-5 md:grid-cols-[1fr_auto] md:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.08em] ${LABEL[r.status][1]}`}>{LABEL[r.status][0]}</span>
                  {r.field && <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-mute">{r.field.name}</span>}
                </div>
                <p className="headline mt-2 text-xl">
                  <Link href={r.status === "published" ? `/magazine/${r.slug}` : `/magazine/write/${r.id}`} className="hover:text-signal">
                    {r.title || "Untitled"}
                  </Link>
                </p>
                <p className="eyebrow mt-1">
                  {r.status === "published" ? `Published ${formatDate(r.published_at)} · ${r.view_count} reads · ${r.like_count} likes` : `Updated ${formatDate(r.updated_at)}`}
                </p>
                {r.review_note && r.status !== "published" && (
                  <p className="mt-2 border-l-2 border-warn pl-3 text-[14px] text-ink-2">Reviewer: {r.review_note}</p>
                )}
              </div>
              <div className="flex gap-2">
                {r.status !== "published" && r.status !== "pending" && (
                  <Link href={`/magazine/write/${r.id}`} className={buttonClass("ghost", "h-9 px-4 text-[13px]")}>Edit</Link>
                )}
                {r.status === "published" && (
                  <Link href={`/magazine/${r.slug}`} className={buttonClass("ghost", "h-9 px-4 text-[13px]")}>View</Link>
                )}
                {["draft", "rejected", "changes_requested"].includes(r.status) && <DeleteArticleButton id={r.id} />}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
