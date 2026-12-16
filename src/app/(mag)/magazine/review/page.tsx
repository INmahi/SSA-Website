import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getViewer, isReviewer } from "@/lib/data";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Review queue", robots: { index: false } };

type Row = {
  id: string; title: string; status: string; submitted_at: string | null; updated_at: string; reading_minutes: number;
  author: { full_name: string; institution: string | null } | null; field: { name: string; color: string } | null;
};

export default async function ReviewQueue({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = "pending" } = await searchParams;
  const { user, profile, supabase } = await getViewer();
  if (!user) redirect("/auth/login?next=/magazine/review");
  if (!isReviewer(profile)) notFound();

  const statuses = tab === "published" ? ["published"] : tab === "returned" ? ["changes_requested", "rejected"] : ["pending"];
  const [{ data }, { count: pendingCount }] = await Promise.all([
    supabase
      .from("articles")
      .select("id, title, status, submitted_at, updated_at, reading_minutes, author:profiles!articles_author_id_fkey(full_name, institution), field:fields(name, color)")
      .in("status", statuses)
      .order(tab === "pending" ? "submitted_at" : "updated_at", { ascending: tab === "pending" })
      .limit(100),
    supabase.from("articles").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  const rows = (data ?? []) as unknown as Row[];

  const tabs = [
    ["pending", `Waiting (${pendingCount ?? 0})`],
    ["returned", "Returned"],
    ["published", "Published"],
  ];

  return (
    <main className="mx-auto max-w-[1100px] px-5 pb-24 pt-10 md:px-10">
      <p className="eyebrow">Reviewer</p>
      <h1 className="display mt-2 border-b-4 border-ink pb-4 text-5xl md:text-7xl">Review queue.</h1>
      <nav className="mt-4 flex gap-1" aria-label="Queue">
        {tabs.map(([k, l]) => (
          <Link key={k} href={`/magazine/review?tab=${k}`} aria-current={tab === k ? "page" : undefined} className={`px-3 py-1.5 font-mono text-[12px] uppercase tracking-[0.06em] ${tab === k ? "bg-ink text-paper" : "hover:bg-paper-2"}`}>
            {l}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <p className="py-20 text-center font-serif text-xl text-ink-2">{tab === "pending" ? "Nothing waiting. Good work." : "Nothing here."}</p>
      ) : (
        <ul className="mt-4">
          {rows.map((r) => (
            <li key={r.id} className="group relative border-b border-line py-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-mute">
                {r.field && <span className="mr-2 inline-block h-2 w-2" style={{ background: r.field.color }} />}
                {r.field?.name} · {r.reading_minutes} min · {tab === "pending" ? `submitted ${formatDate(r.submitted_at)}` : `updated ${formatDate(r.updated_at)}`}
              </p>
              <Link href={`/magazine/review/${r.id}`} className="headline mt-2 block text-xl after:absolute after:inset-0 group-hover:text-signal">
                {r.title}
              </Link>
              <p className="mt-1 text-[14px] text-mute">
                {r.author?.full_name}
                {r.author?.institution ? ` · ${r.author.institution}` : ""}
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
