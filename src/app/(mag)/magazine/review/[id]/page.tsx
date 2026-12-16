import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Cover } from "@/components/magazine/cover";
import { FieldTag } from "@/components/magazine/field-tag";
import { ReviewPanel } from "@/components/magazine/review-panel";
import { getViewer, isReviewer } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { AFFILIATIONS } from "@/lib/types";

export const metadata: Metadata = { title: "Review article", robots: { index: false } };

export default async function ReviewArticle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, profile, supabase } = await getViewer();
  if (!user) redirect(`/auth/login?next=/magazine/review/${id}`);
  if (!isReviewer(profile)) notFound();
  const { data: a } = await supabase
    .from("articles")
    .select("*, author:profiles!articles_author_id_fkey(id, full_name, affiliation, institution, department, division, district), field:fields(id, name, color)")
    .eq("id", id)
    .maybeSingle();
  if (!a) notFound();
  const aff = AFFILIATIONS.find((x) => x.value === a.author?.affiliation)?.label;

  return (
    <main className="mx-auto grid max-w-[1300px] gap-10 px-5 pb-24 pt-8 md:px-10 lg:grid-cols-[1fr_340px]">
      <article>
        <Link href="/magazine/review" className="eyebrow hover:text-signal">← Queue</Link>
        <div className="mt-6">
          <FieldTag field={a.field} link={false} />
          <h1 className="display mt-3 text-4xl md:text-6xl" lang={a.language}>{a.title}</h1>
          {a.dek && <p className="mt-4 font-serif text-xl text-ink-2" lang={a.language}>{a.dek}</p>}
          <p className="eyebrow mt-4">
            {a.reading_minutes} min · {a.language === "bn" ? "Bangla" : "English"} · submitted {formatDate(a.submitted_at)}
          </p>
        </div>
        <Cover src={a.cover_url} alt={a.cover_alt} field={a.field} className="mt-8 aspect-[16/9]" sizes="800px" />
        <div className="prose-ssa mt-10 max-w-[68ch]" lang={a.language} dangerouslySetInnerHTML={{ __html: a.content_html }} />
      </article>
      <aside className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
        <div className="border border-ink bg-card p-5">
          <p className="eyebrow">Author</p>
          <p className="headline mt-1 text-lg">{a.author?.full_name}</p>
          <p className="mt-1 text-[13px] text-mute">
            {[aff, a.author?.department, a.author?.institution].filter(Boolean).join(" · ")}
            <br />
            {[a.author?.district, a.author?.division].filter(Boolean).join(", ")}
          </p>
          <div className="mt-5 border-t border-line pt-5">
            <ReviewPanel id={a.id} status={a.status} note={a.review_note ?? ""} featured={a.featured} slug={a.slug} />
          </div>
        </div>
      </aside>
    </main>
  );
}
