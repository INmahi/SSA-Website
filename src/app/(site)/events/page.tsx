import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { PageHead } from "@/components/site/page-head";
import { getEvents } from "@/lib/data";
import { formatDateRange, year } from "@/lib/format";
import { mediaUrl } from "@/lib/storage";
import { EVENT_CATEGORIES } from "@/lib/types";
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

      <nav aria-label="Filter events" className="mx-auto mt-12 flex max-w-[1440px] flex-wrap gap-2 px-5 md:px-10">
        <FilterChip href="/events" active={!type}>All</FilterChip>
        {cats.map((c) => (
          <FilterChip key={c} href={`/events?type=${c}`} active={type === c}>
            {EVENT_CATEGORIES[c] ?? c}
          </FilterChip>
        ))}
      </nav>

      <div className="mx-auto mt-10 max-w-[1440px] px-5 md:px-10">
        {events.length === 0 && <p className="font-serif text-xl text-ink-2">No events in this category yet.</p>}
        {Array.from(byYear.entries()).map(([y, list]) => (
          <section key={y} className="grid gap-6 border-t border-ink py-8 md:grid-cols-12" aria-label={y}>
            <h2 className="display text-6xl md:col-span-3 md:text-7xl">{y}</h2>
            <ul className="md:col-span-9">
              {list.map((e, i) => (
                <li key={e.id} data-reveal style={{ "--reveal-i": i } as React.CSSProperties}>
                  <article className="group relative grid grid-cols-[96px_1fr] gap-4 border-b border-line py-5 sm:grid-cols-[160px_1fr] md:gap-8">
                    <div className="relative aspect-[4/3] overflow-hidden bg-paper-2">
                      {e.cover_url ? (
                        <Image src={mediaUrl(e.cover_url)!} alt="" fill sizes="160px" className="object-cover grayscale-[30%] transition duration-500 group-hover:grayscale-0" />
                      ) : (
                        <PlateLayer kind={PLATE_FOR[e.category] ?? "contour"} className="absolute inset-0 text-signal/40" />
                      )}
                    </div>
                    <div>
                      <p className="eyebrow">
                        {EVENT_CATEGORIES[e.category] ?? "Event"} · {formatDateRange(e.starts_at, e.ends_at)}
                      </p>
                      <h3 className="headline mt-1 text-xl md:text-2xl">
                        <Link href={`/events/${e.slug}`} className="after:absolute after:inset-0 group-hover:text-signal">
                          {e.title}
                        </Link>
                      </h3>
                      {e.summary && <p className="mt-2 line-clamp-2 max-w-2xl text-[15px] text-ink-2">{e.summary}</p>}
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}

function FilterChip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "true" : undefined}
      className={`border px-3 py-1.5 font-mono text-[12px] uppercase tracking-[0.06em] transition-colors ${
        active ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"
      }`}
    >
      {children}
    </Link>
  );
}
