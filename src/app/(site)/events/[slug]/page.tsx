import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getEvent, getEvents, isHiddenEvent } from "@/lib/data";
import { formatDate, formatDateRange, formatTime } from "@/lib/format";
import { mediaUrl } from "@/lib/storage";
import { EVENT_CATEGORIES } from "@/lib/types";
import { regState } from "@/lib/registration";
import { buttonClass } from "@/components/ui/button-class";

export const revalidate = 300;

export async function generateStaticParams() {
  const events = await getEvents();
  return events.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const e = await getEvent((await params).slug);
  if (!e) return {};
  return {
    title: e.title,
    description: e.summary ?? undefined,
    openGraph: { images: e.cover_url ? [mediaUrl(e.cover_url)!] : [] },
    // Hidden test events (daily site check) must not show up in Google.
    ...(isHiddenEvent(e.slug) ? { robots: { index: false, follow: false } } : {}),
  };
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [e, all] = await Promise.all([getEvent(slug), getEvents()]);
  if (!e) notFound();
  const idx = all.findIndex((x) => x.id === e.id);
  const newer = idx > 0 ? all[idx - 1] : null;
  const older = idx >= 0 && idx < all.length - 1 ? all[idx + 1] : null;
  const reg = regState({ reg_mode: e.reg_mode ?? "off", reg_opens_at: e.reg_opens_at ?? null, reg_closes_at: e.reg_closes_at ?? null });

  return (
    <main className="pb-24">
      <article className="mx-auto max-w-[1440px] px-5 pt-[calc(var(--header-h)+3rem)] md:px-10">
        <Link href="/events" className="eyebrow hover:text-signal">← All events</Link>
        <div className="mt-6 grid gap-4 border-t border-ink pt-4 md:grid-cols-12">
          <p className="eyebrow !text-ink md:col-span-3">{EVENT_CATEGORIES[e.category] ?? "Event"}</p>
          <div className="md:col-span-9">
            <h1 className="display text-5xl md:text-8xl">{e.title}</h1>
            <dl className="mt-8 grid gap-6 border-t border-line pt-4 sm:grid-cols-3">
              <div>
                <dt className="eyebrow">When</dt>
                <dd className="mt-1 text-[15px]">
                  {formatDateRange(e.starts_at, e.ends_at)}
                  {e.starts_at && formatTime(e.starts_at) !== "12:00 am" ? `, ${formatTime(e.starts_at)}` : ""}
                </dd>
              </div>
              {e.location && (
                <div>
                  <dt className="eyebrow">Where</dt>
                  <dd className="mt-1 text-[15px]">{e.location}</dd>
                </div>
              )}
              {e.source_url && (
                <div>
                  <dt className="eyebrow">Original post</dt>
                  <dd className="mt-1 text-[15px]">
                    <a href={e.source_url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-signal">
                      View on Facebook ↗
                    </a>
                  </dd>
                </div>
              )}
            </dl>
            {reg !== "off" && (
              <div className="mt-8 flex flex-wrap items-center gap-4 rounded-md border border-line bg-card p-5">
                {reg === "open" ? (
                  <>
                    <a href={`/events/${e.slug}/register`} className={buttonClass("primary", "h-12 px-7")}>
                      Register now <span aria-hidden>→</span>
                    </a>
                    <span className="text-[14px] text-ink-2">
                      {e.reg_closes_at ? `Registration closes on ${formatDate(e.reg_closes_at)}.` : "Registration is open."}
                      {e.reg_mode === "members" ? " For SSA members." : ""}
                    </span>
                  </>
                ) : (
                  <span className="text-[15px] text-ink-2">
                    {reg === "upcoming" ? `Registration opens on ${formatDate(e.reg_opens_at!)}.` : "Registration for this event has closed."}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {e.cover_url && (
          <div className="relative mt-12 aspect-[16/9] overflow-hidden bg-paper-2 md:mt-16">
            <Image src={mediaUrl(e.cover_url)!} alt={e.title} fill priority sizes="100vw" className="object-cover" />
          </div>
        )}

        <div className="mt-12 grid gap-8 md:grid-cols-12">
          <div className="md:col-span-7 md:col-start-4">
            {e.summary && <p className="headline text-2xl md:text-3xl">{e.summary}</p>}
            {e.body && (
              <div className="prose-ssa mt-8">
                {e.body.split(/\n{2,}/).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            )}
          </div>
        </div>

        {e.gallery?.length > 0 && (
          <div className="mt-16 grid grid-cols-2 gap-2 md:grid-cols-4">
            {e.gallery.map((g) => (
              <div key={g} className="relative aspect-square overflow-hidden bg-paper-2">
                <Image src={mediaUrl(g)!} alt="" fill sizes="25vw" className="object-cover" />
              </div>
            ))}
          </div>
        )}

        <nav aria-label="More events" className="mt-20 grid gap-px border-t border-ink bg-line md:grid-cols-2">
          {older ? (
            <Link href={`/events/${older.slug}`} className="group bg-paper py-6 pr-6">
              <p className="eyebrow">← Earlier</p>
              <p className="headline mt-2 text-xl group-hover:text-signal">{older.title}</p>
            </Link>
          ) : <span className="bg-paper" />}
          {newer ? (
            <Link href={`/events/${newer.slug}`} className="group bg-paper py-6 text-right md:pl-6">
              <p className="eyebrow">Later →</p>
              <p className="headline mt-2 text-xl group-hover:text-signal">{newer.title}</p>
            </Link>
          ) : <span className="bg-paper" />}
        </nav>
      </article>
    </main>
  );
}
