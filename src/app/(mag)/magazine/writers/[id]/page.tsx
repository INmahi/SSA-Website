import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/magazine/article-card";
import { getAuthor, getPublishedArticles } from "@/lib/data";
import { formatDate, initials } from "@/lib/format";
import { AFFILIATIONS } from "@/lib/types";

export const revalidate = 600;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const p = await getAuthor((await params).id);
  return { title: p?.full_name || "Writer" };
}

export default async function WriterPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [p, { items, total }] = await Promise.all([getAuthor(id), getPublishedArticles({ authorId: id, limit: 50 })]);
  if (!p) notFound();
  const aff = AFFILIATIONS.find((x) => x.value === p.affiliation)?.label;
  return (
    <main className="mx-auto max-w-[1440px] px-5 pb-24 pt-12 md:px-10">
      <header className="grid gap-6 border-b-4 border-ink pb-8 md:grid-cols-[120px_1fr]">
        <span className="flex h-28 w-28 items-center justify-center bg-ink font-mono text-3xl text-paper">{initials(p.full_name || "W")}</span>
        <div>
          <p className="eyebrow">Writer</p>
          <h1 className="display mt-2 text-5xl md:text-7xl">{p.full_name || "Unnamed writer"}</h1>
          <p className="mt-3 text-ink-2">
            {[aff, p.department, p.institution].filter(Boolean).join(" · ")}
            {p.district ? ` · ${p.district}` : ""}
          </p>
          {p.bio && <p className="mt-3 max-w-2xl font-serif text-lg">{p.bio}</p>}
          <p className="eyebrow mt-4">{total} published · writing since {formatDate(p.created_at, { day: undefined })}</p>
        </div>
      </header>
      {items.length === 0 ? (
        <p className="py-16 font-serif text-xl text-ink-2">No published articles yet.</p>
      ) : (
        <div className="mt-10 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => (
            <ArticleCard key={a.id} a={a} />
          ))}
        </div>
      )}
    </main>
  );
}
