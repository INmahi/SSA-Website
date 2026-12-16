import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { PageHead } from "@/components/site/page-head";
import { getEvents } from "@/lib/data";
import { formatDateRange, year } from "@/lib/format";
import { mediaUrl } from "@/lib/storage";
import { EVENT_CATEGORIES } from "@/lib/types";
import { CategorySelect } from "@/components/events/category-select";
import { TimelineCurve } from "@/components/events/timeline-curve";
import { PlateLayer, type PlateKind } from "@/components/home/science-plates";

const PLATE_FOR: Record<string, PlateKind> = { observation: "stars", talk: "wave", workshop: "lattice", festival: "orbit", competition: "spectrum", olympiad: "spectrum", hackathon: "lattice" };

export const revalidate = 300;
export const metadata: Metadata = { title: "Events", description: "Talks, workshops, study circles, festivals and hackathons by SUST Science Arena." };

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const all = await getEvents();
  const events = type ? all.filter((e) => e.category === type) : all;
  const cats = Array.from(new Set(all.map((e) => e.category)));
  const byYear = new Map<string, typeof events>();
  for (const e of events) {
    const y = year(e.starts_at) || "Undated";
    byYear.set(y, [...(byYear.get(y) ?? []), e]);
  }

  return (
    <main className="pb-24">
      <PageHead n="01" kicker="Events" title="Events." intro={<>Everything we have run, newest first. {all.length} events on record.</>} />

      <div className="mx-auto mt-8 flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 md:px-10">
        <CategorySelect
          value={type ?? ""}
          options={[
            { value: "", label: "All events", count: all.length },
            ...cats.map((c) => ({ value: c, label: EVENT_CATEGORIES[c] ?? c, count: all.filter((e) => e.category === c).length })),
          ]}
        />
        {type && <p className="text-[14px] text-mute">{events.length} {events.length === 1 ? "event" : "events"}</p>}
      </div>

      {events.length === 0 ? (
        <p className="mx-auto mt-10 max-w-[1440px] px-5 font-serif text-xl text-ink-2 md:px-10">No events in this category yet.</p>
      ) : (
        <TimelineCurve className="mx-auto mt-12 max-w-[1240px] px-5 md:px-10">
          <ol className="relative z-10">
            {Array.from(byYear.entries()).map(([y, list]) => (
              <li key={y} aria-label={y}>
                <h2 className="flex pb-8 pt-4 first:pt-0 md:justify-center">
                  <span data-node className="display rounded-full border border-ink bg-paper px-5 py-1.5 text-3xl md:text-4xl">
                    {y}
                  </span>
                </h2>
                <ol className="pb-10">
                  {list.map((e, i) => {
                    const left = i % 2 === 0;
                    return (
                      <li
                        key={e.id}
                        className={`relative pl-12 md:grid md:grid-cols-2 md:pl-0 ${i > 0 ? "mt-6 md:-mt-12" : ""}`}
                      >
                        {/* Dot on the curve, and a short tick out to the card. */}
                        <span
                          data-node
                          className={`absolute top-[46px] z-10 h-3.5 w-3.5 -ml-[7px] -mt-[7px] rounded-full border-2 border-signal bg-paper ${
                            left ? "left-[10px] md:left-[calc(50%-40px)]" : "left-[26px] md:left-[calc(50%+40px)]"
                          }`}
                        />
                        <span
                          aria-hidden
                          className={`absolute top-[46px] h-px bg-signal/50 ${
                            left ? "left-[10px] w-[38px] md:left-[calc(50%-80px)] md:w-[40px]" : "left-[26px] w-[22px] md:left-[calc(50%+40px)] md:w-[40px]"
                          }`}
                        />
                        <article
                          data-reveal={left ? "left" : "right"}
                          className={`group relative grid grid-cols-[88px_1fr] gap-4 bg-paper/90 py-2 sm:grid-cols-[128px_1fr] ${
                            left ? "md:col-start-1 md:mr-20 md:grid-cols-[1fr_128px] md:text-right" : "md:col-start-2 md:ml-20"
                          }`}
                        >
                          <div className={`relative aspect-[4/3] overflow-hidden bg-paper-2 ${left ? "md:order-2" : ""}`}>
                            {e.cover_url ? (
                              <Image src={mediaUrl(e.cover_url)!} alt="" fill sizes="128px" className="object-cover grayscale-[30%] transition duration-500 group-hover:grayscale-0" />
                            ) : (
                              <PlateLayer kind={PLATE_FOR[e.category] ?? "contour"} className="absolute inset-0 text-signal/40" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="eyebrow">
                              {EVENT_CATEGORIES[e.category] ?? "Event"} · {formatDateRange(e.starts_at, e.ends_at)}
                            </p>
                            <h3 className="headline mt-1 text-lg md:text-xl">
                              <Link href={`/events/${e.slug}`} className="after:absolute after:inset-0 group-hover:text-signal">
                                {e.title}
                              </Link>
                            </h3>
                            {e.summary && <p className="mt-1.5 line-clamp-2 text-[14px] text-ink-2">{e.summary}</p>}
                          </div>
                        </article>
                      </li>
                    );
                  })}
                </ol>
              </li>
            ))}
          </ol>
        </TimelineCurve>
      )}
    </main>
  );
}
