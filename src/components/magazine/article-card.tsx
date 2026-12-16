import Link from "next/link";
import type { ArticleCardData } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { Cover } from "./cover";
import { FieldTag } from "./field-tag";

type Variant = "default" | "lead" | "compact" | "row";

export function ArticleCard({ a, variant = "default", index }: { a: ArticleCardData; variant?: Variant; index?: number }) {
  const href = `/magazine/${a.slug}`;
  // The author's short intro; older pieces without one fall back to the opening lines.
  const intro = a.dek || a.excerpt;
  const byline = (
    <p className="mt-3 text-[13px] text-mute">
      <span className="font-medium text-ink">{a.author?.full_name || "SSA Desk"}</span>
      {a.author?.institution ? <span> · {a.author.institution}</span> : null}
    </p>
  );
  const meta = (
    <p className="eyebrow mt-2">
      {formatDate(a.published_at)} · {a.reading_minutes} min read
    </p>
  );

  if (variant === "row") {
    return (
      <article className="group relative grid grid-cols-[auto_1fr] gap-5 border-t border-line py-6 md:grid-cols-[3rem_1fr_220px] md:gap-8">
        <span className="eyebrow pt-1 !text-ink">{String((index ?? 0) + 1).padStart(2, "0")}</span>
        <div>
          <FieldTag field={a.field} />
          <h3 className="headline mt-2 text-xl md:text-2xl" lang={a.language}>
            <Link href={href} className="after:absolute after:inset-0 group-hover:text-signal">
              {a.title}
            </Link>
          </h3>
          {intro && <p className="mt-2 line-clamp-2 max-w-2xl font-serif text-[17px] text-ink-2" lang={a.language}>{intro}</p>}
          {byline}
        </div>
        <Cover src={a.cover_url} alt={a.cover_alt} field={a.field} className="hidden aspect-[4/3] md:block" sizes="220px" />
      </article>
    );
  }

  if (variant === "lead") {
    return (
      <article className="group relative grid gap-6 md:grid-cols-12 md:gap-10">
        <Cover src={a.cover_url} alt={a.cover_alt} field={a.field} priority className="aspect-[16/10] md:col-span-7" sizes="(min-width: 768px) 58vw, 100vw" />
        <div className="flex flex-col justify-end md:col-span-5">
          <FieldTag field={a.field} />
          <h2 className="display mt-3 text-4xl md:text-6xl" lang={a.language}>
            <Link href={href} className="after:absolute after:inset-0 group-hover:text-signal">
              {a.title}
            </Link>
          </h2>
          {intro && <p className="mt-4 font-serif text-xl leading-snug text-ink-2" lang={a.language}>{intro}</p>}
          {byline}
          {meta}
        </div>
      </article>
    );
  }

  return (
    <article className="group relative flex flex-col">
      <Cover src={a.cover_url} alt={a.cover_alt} field={a.field} className={variant === "compact" ? "aspect-[3/2]" : "aspect-[4/3]"} />
      <div className="mt-4 flex flex-1 flex-col">
        <FieldTag field={a.field} />
        <h3 className={`headline mt-2 ${variant === "compact" ? "text-lg" : "text-2xl"}`} lang={a.language}>
          <Link href={href} className="after:absolute after:inset-0 group-hover:text-signal">
            {a.title}
          </Link>
        </h3>
        {intro && (
          <p className={`mt-2 font-serif leading-snug text-ink-2 ${variant === "compact" ? "line-clamp-2 text-[15px]" : "line-clamp-3 text-[17px]"}`} lang={a.language}>
            {intro}
          </p>
        )}
        {byline}
        {meta}
      </div>
    </article>
  );
}
