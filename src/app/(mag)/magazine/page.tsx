import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArticleCard } from "@/components/magazine/article-card";
import { FeedControls } from "@/components/magazine/feed-controls";
import { buttonClass } from "@/components/ui/button-class";
import { getFields, getPublishedArticles } from "@/lib/data";

export const metadata: Metadata = {
  title: "SSA Magazine",
  description: "Science writing by students and faculty, reviewed by SUST Science Arena.",
};

const PAGE = 12;

type SP = { field?: string; sort?: string; q?: string; page?: string };

export default async function MagazinePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const fields = await getFields();
  const page = Math.max(1, Number(sp.page) || 1);
  const sort = sp.sort === "popular" ? "popular" : "latest";
  const { items, total } = await getPublishedArticles({ field: sp.field, sort, q: sp.q, limit: PAGE * page });
  const activeField = fields.find((f) => f.id === sp.field);
  const filtered = Boolean(sp.field || sp.q || sp.sort);
  // Front page leads with the featured piece, if any, then everything else by date.
  const lead = items.find((a) => a.featured) ?? items[0];
  const rest = items.filter((a) => a !== lead);

  return (
    <main className="pb-24">
      <header className="mx-auto max-w-[1440px] px-5 pb-8 pt-10 md:px-10 md:pt-14">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b-4 border-ink pb-4">
          <h1 className="display text-[15vw] md:text-[9rem]">{activeField ? activeField.name : "Magazine"}</h1>
          <div className="flex flex-col items-start gap-3 md:items-end">
            <p className="eyebrow max-w-xs md:text-right">
              {activeField?.description ?? "Science writing by students and faculty, reviewed by SUST Science Arena."}
            </p>
            <Link href="/magazine/write" className={buttonClass("primary", "h-10")}>
              Write an article
            </Link>
          </div>
        </div>
        <p className="eyebrow mt-3 flex justify-between">
          <span>{total} {total === 1 ? "article" : "articles"}{sp.q ? ` matching “${sp.q}”` : ""}</span>
        </p>
      </header>

      <Suspense>
        <FeedControls fields={fields.map(({ id, name, color }) => ({ id, name, color }))} />
      </Suspense>

      <div id="feed" className="mx-auto max-w-[1440px] px-5 md:px-10">
        {items.length === 0 ? (
          <div className="py-24 text-center">
            <p className="headline text-3xl">Nothing here yet.</p>
            <p className="mt-3 text-ink-2">
              {filtered ? "Try another field, or clear the search." : "Be the first to write for SSA Magazine."}
            </p>
            <Link href={filtered ? "/magazine" : "/magazine/write"} className={buttonClass("ink", "mt-6")}>
              {filtered ? "Show all articles" : "Write an article"}
            </Link>
          </div>
        ) : (
          <>
            {!filtered && lead ? (
              <>
                <div className="py-10">
                  <ArticleCard a={lead} variant="lead" />
                </div>
                <div className="grid gap-x-8 gap-y-12 border-t border-ink pt-10 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.slice(0, 6).map((a) => (
                    <ArticleCard key={a.id} a={a} />
                  ))}
                </div>
                {rest.length > 6 && (
                  <section className="mt-16 border-t-4 border-ink pt-4">
                    <h2 className="eyebrow !text-ink">More from the magazine</h2>
                    <div className="mt-4">
                      {rest.slice(6).map((a, i) => (
                        <ArticleCard key={a.id} a={a} variant="row" index={i} />
                      ))}
                    </div>
                  </section>
                )}
              </>
            ) : (
              <div className="pt-6">
                {items.map((a, i) => (
                  <ArticleCard key={a.id} a={a} variant="row" index={i} />
                ))}
              </div>
            )}
            {items.length < total && (
              <div className="mt-12 flex justify-center">
                <Link
                  href={`/magazine?${new URLSearchParams({ ...(sp as Record<string, string>), page: String(page + 1) }).toString()}`}
                  scroll={false}
                  className={buttonClass("ghost")}
                >
                  Load more
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
