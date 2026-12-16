import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleActions } from "@/components/magazine/article-actions";
import { ArticleCard } from "@/components/magazine/article-card";
import { Cover } from "@/components/magazine/cover";
import { FieldTag } from "@/components/magazine/field-tag";
import { getPublishedArticle, getPublishedArticles } from "@/lib/data";
import { formatDate, initials } from "@/lib/format";
import { mediaUrl } from "@/lib/storage";
import { AFFILIATIONS } from "@/lib/types";

export const revalidate = 600;

export async function generateStaticParams() {
  const { items } = await getPublishedArticles({ limit: 50 });
  return items.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = await getPublishedArticle(decodeURIComponent((await params).slug));
  if (!a) return { title: "Article not found" };
  return {
    title: a.title,
    description: a.dek ?? a.excerpt ?? undefined,
    openGraph: { type: "article", title: a.title, description: a.dek ?? undefined, images: a.cover_url ? [mediaUrl(a.cover_url)!] : [] },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await params).slug);
  const a = await getPublishedArticle(slug);
  if (!a) notFound();
  const { items: related } = await getPublishedArticles({ field: a.field_id, limit: 4 });
  const more = related.filter((r) => r.id !== a.id).slice(0, 3);
  const author = a.author_full;
  const aff = AFFILIATIONS.find((x) => x.value === author?.affiliation)?.label;

  return (
    <main className="pb-24">
      <article>
        <header className="mx-auto max-w-[1440px] px-5 pt-10 md:px-10 md:pt-16">
          <div className="mx-auto max-w-4xl text-center">
            <FieldTag field={a.field} />
            <h1 className="display mt-5 text-[11vw] md:text-[5.4rem]" lang={a.language}>
              {a.title}
            </h1>
            {a.dek && (
              <p className="mx-auto mt-6 max-w-2xl font-serif text-xl leading-snug text-ink-2 md:text-2xl" lang={a.language}>
                {a.dek}
              </p>
            )}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[14px]">
              <Link href={`/magazine/writers/${a.author_id}`} className="flex items-center gap-2 font-semibold hover:text-signal">
                <span className="flex h-8 w-8 items-center justify-center bg-ink font-mono text-[11px] text-paper">{initials(author?.full_name ?? "S")}</span>
                {author?.full_name || "SSA Desk"}
              </Link>
              <span className="eyebrow">{formatDate(a.published_at)}</span>
              <span className="eyebrow">{a.reading_minutes} min read</span>
            </div>
          </div>
        </header>

        <figure className="mx-auto mt-10 max-w-[1200px] px-5 md:mt-14 md:px-10">
          <Cover src={a.cover_url} alt={a.cover_alt} field={a.field} priority sizes="(min-width: 1200px) 1200px, 100vw" className="aspect-[16/9]" />
          {a.cover_alt && a.cover_url && <figcaption className="eyebrow mt-2">{a.cover_alt}</figcaption>}
        </figure>

        <div className="mx-auto mt-12 grid max-w-[1200px] gap-10 px-5 md:grid-cols-12 md:px-10">
          <aside className="order-2 md:order-1 md:col-span-3">
            <div className="sticky top-[calc(var(--header-h)+1.5rem)] space-y-6">
              <ArticleActions id={a.id} initialLikes={a.like_count} title={a.title} />
              <p className="eyebrow">{a.view_count.toLocaleString("en")} reads</p>
              {a.tags?.length > 0 && (
                <ul className="flex flex-wrap gap-1.5">
                  {a.tags.map((t) => (
                    <li key={t} className="border border-line px-2 py-0.5 font-mono text-[11px]">#{t}</li>
                  ))}
                </ul>
              )}
            </div>
          </aside>
          <div className="order-1 md:order-2 md:col-span-8 md:col-start-4 lg:col-span-7 lg:col-start-4">
            <div className="prose-ssa" lang={a.language} dangerouslySetInnerHTML={{ __html: a.content_html }} />

            <section aria-label="About the author" className="mt-16 grid grid-cols-[56px_1fr] gap-4 border-t-4 border-ink pt-6">
              {author?.avatar_url ? (
                <Image src={mediaUrl(author.avatar_url)!} alt="" width={56} height={56} className="h-14 w-14 object-cover" />
              ) : (
                <span className="flex h-14 w-14 items-center justify-center bg-ink font-mono text-[14px] text-paper">{initials(author?.full_name ?? "S")}</span>
              )}
              <div>
                <p className="eyebrow">Written by</p>
                <Link href={`/magazine/writers/${a.author_id}`} className="headline mt-1 block text-xl hover:text-signal">
                  {author?.full_name || "SSA Desk"}
                </Link>
                <p className="mt-1 text-[14px] text-mute">
                  {[aff, author?.department, author?.institution].filter(Boolean).join(" · ")}
                </p>
                {author?.bio && <p className="mt-3 text-[15px] text-ink-2">{author.bio}</p>}
              </div>
            </section>
          </div>
        </div>
      </article>

      {more.length > 0 && (
        <section className="mx-auto mt-24 max-w-[1440px] px-5 md:px-10" aria-labelledby="more-title">
          <div className="flex items-baseline justify-between border-t-4 border-ink pt-4">
            <h2 id="more-title" className="eyebrow !text-ink">More in {a.field?.name}</h2>
            <Link href={`/magazine?field=${a.field_id}`} className="eyebrow hover:text-signal">See all →</Link>
          </div>
          <div className="mt-8 grid gap-10 md:grid-cols-3">
            {more.map((r) => (
              <ArticleCard key={r.id} a={r} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
