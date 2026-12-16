import Image from "next/image";
import Link from "next/link";
import { FieldLines } from "@/components/home/field-lines";
import { HeroWheel } from "@/components/home/hero-wheel";
import { ExploreButton } from "@/components/home/section-deck";
import { PlateLayer, type PlateKind } from "@/components/home/science-plates";
import { ArticleCard } from "@/components/magazine/article-card";
import { buttonClass } from "@/components/ui/button-class";
import { PendingLink } from "@/components/ui/pending-link";
import { ExpandingCards } from "@/components/home/expanding-cards";
import { CountUp } from "@/components/home/count-up";
import { getEvents, getFields, getHomeContent, getHomepageArticles } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { mediaUrl } from "@/lib/storage";
import { EVENT_CATEGORIES } from "@/lib/types";

export const revalidate = 300;


function Backdrop({ plate, strength = 0.2 }: { plate: PlateKind; strength?: number }) {
  return (
    <div className="deck-bg" aria-hidden>
      <div className="absolute inset-0" style={{ opacity: strength }}>
        <PlateLayer kind={plate} color="var(--color-ink)" className="absolute inset-0" />
      </div>
      <div className="deck-fade" />
    </div>
  );
}

function SectionTitle({ id, title, intro, action }: { id: string; title: string; intro?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6 border-b border-ink pb-5">
      <div className="max-w-3xl">
        <h2 id={id} className="display text-5xl md:text-7xl" data-reveal>
          {title}
        </h2>
        {intro && (
          <p className="mt-4 text-lg leading-snug text-ink-2 md:text-xl" data-reveal style={{ "--reveal-i": 1 } as React.CSSProperties}>
            {intro}
          </p>
        )}
      </div>
      {action && <div data-reveal style={{ "--reveal-i": 2 } as React.CSSProperties}>{action}</div>}
    </div>
  );
}

/** Alternate cards slide in from the left and right. */
const side = (i: number, cols: number) => ((i % cols) < cols / 2 ? "left" : "right");

export default async function HomePage() {
  const [articles, events, fields, C] = await Promise.all([getHomepageArticles(3), getEvents(40), getFields(), getHomeContent()]);
  const recent = events.slice(0, 8);
  const photoSlides = (C.hero.photos ?? [])
    .filter((p) => p.img)
    .slice(0, 9) // the wheel spaces photos 40° apart, so nine fit around it
    .map((p) => ({ src: mediaUrl(p.img)!, title: p.title, href: "/events", summary: p.text }));
  const slides = photoSlides.length
    ? photoSlides
    : events
        .filter((e) => e.cover_url)
        .slice(0, 8)
        .map((e) => ({ src: mediaUrl(e.cover_url)!, title: e.title, href: `/events/${e.slug}`, meta: formatDate(e.starts_at), summary: e.summary ?? undefined }));

  return (
    <main>

      {/* Hero */}
      <section data-deck aria-labelledby="hero-title" className="deck-section flex min-h-svh flex-col overflow-hidden [--R:min(50svh,30vw)] xl:[--R:min(56svh,38vw)]">
        {/* Field lines fade out before the hero's bottom edge, so they never run into the next section. */}
        <div className="absolute inset-0 z-0 opacity-70 [mask-image:linear-gradient(to_bottom,black_70%,transparent_96%)]">
          <FieldLines />
        </div>
        <HeroWheel slides={slides} />
        <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-start px-5 pb-0 pt-[calc(var(--header-h)+1.5rem)] md:justify-center md:px-10 md:pb-12 md:pt-[calc(var(--header-h)+2rem)]">
          <div className="pointer-events-none relative z-10 max-w-3xl max-md:my-auto max-md:py-6 md:max-w-[calc(100%-var(--R)*1.55)]">
            <p className="eyebrow mb-6 !text-ink">
              <span className="mr-2 inline-block h-2 w-2 bg-signal align-middle" /> {C.hero.kicker}
            </p>
            <h1 id="hero-title" className="display text-[min(12.5vw,8.5svh)] leading-[0.9] md:text-[min(6.6rem,10svh,7vw)] xl:text-[min(7.6rem,11.5svh,6.4vw)]">
              {C.hero.titleLines.map((l) => (
                <span key={l} className="block">{l}</span>
              ))}
              <span className="block text-signal">{C.hero.titleAccent}</span>
            </h1>
            <p className="mt-5 max-w-xl text-[16px] leading-snug text-ink-2 md:mt-7 md:text-xl xl:max-w-2xl xl:text-[22px]">{C.hero.intro}</p>
            <div className="pointer-events-auto mt-6 flex flex-wrap gap-3 md:mt-9">
              <ExploreButton className={buttonClass("ink", "h-12 px-6 text-[15px] md:h-14 md:px-7")}>
                {C.hero.ctaPrimary} <span aria-hidden>↓</span>
              </ExploreButton>
              <PendingLink href="/magazine" className={buttonClass("primary", "h-12 px-6 text-[15px] md:h-14 md:px-7")}>
                {C.hero.ctaSecondary} <span aria-hidden>→</span>
              </PendingLink>
            </div>
          </div>
          {/* Top padding clears the half of the front photo that rises above the wheel rim, plus a gap below the buttons. */}
          <div className="-mx-5 pt-[calc(min(60vw,30svh)*0.36+2.5rem)] md:hidden">
            <HeroWheel slides={slides} side="bottom" />
          </div>
        </div>
      </section>

      {/* What we do */}
      <section data-deck aria-labelledby="what-title" className="deck-section">
        <Backdrop plate="stars" />
        <div className="relative z-10 mx-auto max-w-[1440px] px-5 py-12 md:py-24 md:px-10">
          <SectionTitle id="what-title" title={C.about.title} intro={C.about.intro} />
          <ExpandingCards items={C.about.items} />
          <dl className="mt-10 grid grid-cols-2 gap-6 md:grid-cols-4" data-reveal>
            {[
              [String(events.length || 19), "events in our archive"],
              ["2020", "first event on record"],
              [String(fields.length || 24), "fields in the magazine"],
              ["15K+", "people follow us"],
            ].map(([v, l]) => (
              <div key={l} className="border-t border-ink pt-3">
                <dd className="display text-5xl"><CountUp value={v} /></dd>
                <dt className="mt-2 text-[14px] text-mute">{l}</dt>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Events */}
      <section data-deck aria-labelledby="events-title" className="deck-section">
        <Backdrop plate="contour" />
        <div className="relative z-10 mx-auto max-w-[1440px] px-5 py-12 md:py-24 md:px-10">
          <SectionTitle
            id="events-title"
            title={C.events.title}
            intro={C.events.intro}
            action={
              <PendingLink href="/events" className={buttonClass("ink", "h-12")}>
                {events.length ? `All ${events.length} events` : "All events"} →
              </PendingLink>
            }
          />
          <div className="mt-10 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {recent.map((e, i) => (
              <article
                key={e.id}
                className={`group relative ${i >= 6 ? "hidden 2xl:block" : ""}`}
                data-reveal={i % 2 ? "right" : "left"}
                style={{ "--reveal-i": i % 4 } as React.CSSProperties}
              >
                <div className="relative aspect-[3/2] overflow-hidden bg-paper-2">
                  {e.cover_url && (
                    <Image
                      src={mediaUrl(e.cover_url)!}
                      alt=""
                      fill
                      sizes="(min-width:1536px) 22vw, (min-width:1024px) 30vw, (min-width:640px) 50vw, 100vw"
                      className="object-cover grayscale-[35%] transition-[transform,filter] duration-700 group-hover:scale-[1.03] group-hover:grayscale-0"
                    />
                  )}
                  <span className="absolute left-0 top-0 z-10 bg-paper px-2 py-1 font-mono text-[11px] uppercase tracking-[0.08em]">
                    {EVENT_CATEGORIES[e.category] ?? "Event"}
                  </span>
                  {/* Details slide up over the photo on hover (desktop). */}
                  <div className="absolute inset-0 hidden flex-col justify-end bg-gradient-to-t from-ink/90 via-ink/60 to-ink/0 p-4 text-paper opacity-0 transition-opacity duration-500 group-hover:opacity-100 md:flex">
                    <div className="translate-y-4 transition-transform duration-500 ease-out group-hover:translate-y-0">
                      {e.summary && <p className="line-clamp-3 text-[14px] leading-snug">{e.summary}</p>}
                      <p className="mt-2 text-[12px] text-paper/70">
                        {[formatDate(e.starts_at), e.location].filter(Boolean).join(" · ")}
                      </p>
                      <p className="mt-2 text-[13px] font-semibold">View event →</p>
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-[13px] text-mute">{formatDate(e.starts_at)}</p>
                <h3 className="headline mt-1 text-lg">
                  <Link href={`/events/${e.slug}`} className="after:absolute after:inset-0 group-hover:text-signal">
                    {e.title}
                  </Link>
                </h3>
                {e.summary && <p className="mt-1 line-clamp-2 text-[14px] text-ink-2 md:hidden">{e.summary}</p>}
              </article>
            ))}
          </div>
          <div className="mt-10 flex justify-center" data-reveal>
            <PendingLink href="/events" className={buttonClass("primary", "h-12 px-7 text-[15px]")}>
              View all events <span aria-hidden>→</span>
            </PendingLink>
          </div>
        </div>
      </section>

      {/* Magazine */}
      <section data-deck aria-labelledby="mag-title" className="deck-section">
        <Backdrop plate="orbit" />
        <div className="relative z-10 mx-auto max-w-[1440px] px-5 py-12 md:py-24 md:px-10">
          <SectionTitle
            id="mag-title"
            title={C.magazine.title}
            intro={C.magazine.intro}
            action={
              <div className="flex flex-wrap gap-3">
                <PendingLink href="/magazine" className={buttonClass("ink", "h-12")}>Read the magazine →</PendingLink>
                <PendingLink href="/magazine/write" className={buttonClass("ghost", "h-12")}>Write for us</PendingLink>
              </div>
            }
          />
          <ol className="mt-8 grid gap-px bg-line md:grid-cols-3" data-reveal>
            {C.magazine.steps.map(([t, d], i) => (
              <li key={t} className="flex gap-4 bg-paper p-5">
                <span className="display text-3xl text-signal">{i + 1}</span>
                <span>
                  <span className="headline block text-lg">{t}</span>
                  <span className="mt-1 block text-[14px] text-ink-2">{d}</span>
                </span>
              </li>
            ))}
          </ol>
          {articles.length > 0 ? (
            <div className="mt-10 grid gap-8 md:grid-cols-3 xl:mx-auto xl:max-w-[1180px]">
              {articles.map((a, i) => (
                <div key={a.id} data-reveal={side(i, 3)} style={{ "--reveal-i": i } as React.CSSProperties}>
                  <ArticleCard a={a} variant="compact" />
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-10 font-serif text-xl text-ink-2">The first issue is being reviewed right now.</p>
          )}
        </div>
      </section>

      {/* Get involved */}
      <section data-deck aria-labelledby="join-title" className="deck-section flex flex-col">
        <Backdrop plate="wave" strength={0.34} />
        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center px-5 py-12 md:py-24 md:px-10">
          <SectionTitle id="join-title" title={C.join.title} />
          <div className="mt-10 grid divide-y divide-line border-y border-line md:grid-cols-3 md:divide-x md:divide-y-0">
            {C.join.cards.map((c, i) => {
              const ext = c.href.startsWith("http");
              const cls = "group block bg-paper/60 p-6 backdrop-blur-[1px] transition-colors hover:bg-ink hover:text-paper md:p-8";
              const inner = (
                <>
                  <p className="text-[13px] font-medium text-signal">{c.label}</p>
                  <p className="headline mt-3 text-2xl">{c.title} {ext ? "↗" : "→"}</p>
                </>
              );
              return (
                <div key={c.title} data-reveal={side(i, 3)} style={{ "--reveal-i": i } as React.CSSProperties}>
                  {ext ? (
                    <a href={c.href} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>
                  ) : (
                    <Link href={c.href} className={cls}>{inner}</Link>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact, team and alumni strips share one fixed science background. */}
      <div className="deck-section">
      <Backdrop plate="contour" strength={0.26} />
      <section aria-label={C.contact.title} className="relative z-10 border-t border-line bg-paper-2/40">
        <div className="mx-auto grid max-w-[1440px] gap-6 px-5 py-8 md:grid-cols-[1fr_auto] md:items-center md:px-10 md:py-10" data-reveal>
          <div>
            <h2 className="headline text-2xl md:text-3xl">{C.contact.title}</h2>
            <p className="mt-1.5 max-w-xl text-[15px] text-ink-2">{C.contact.text}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <PendingLink href="/team" className={buttonClass("ink", "h-11 px-5 text-[14px]")}>
              {C.contact.teamCta} <span aria-hidden>→</span>
            </PendingLink>
            <PendingLink href="/contact" className={buttonClass("primary", "h-11 px-5 text-[14px]")}>
              {C.contact.contactCta} <span aria-hidden>→</span>
            </PendingLink>
            <a href="https://www.facebook.com/SUSTScienceArena" target="_blank" rel="noopener noreferrer" className={buttonClass("ghost", "h-11 px-5 text-[14px]")}>
              Facebook <span aria-hidden>↗</span>
            </a>
          </div>
        </div>
      </section>

      {/* Team + alumni strips */}
      {[
        { href: "/team", title: C.people.teamTitle, text: C.people.teamText, cta: C.people.teamCta, bg: "bg-transparent" },
        { href: "/alumni", title: C.people.alumniTitle, text: C.people.alumniText, cta: C.people.alumniCta, bg: "bg-paper-2/40" },
      ].map((c) => (
        <section key={c.href} aria-label={c.title} className={`relative z-10 border-t border-line ${c.bg}`}>
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-5 py-6 md:px-10 md:py-7" data-reveal>
            <div>
              <h2 className="headline text-xl md:text-2xl">{c.title}</h2>
              <p className="mt-1 max-w-xl text-[14.5px] text-ink-2">{c.text}</p>
            </div>
            <PendingLink href={c.href} className={buttonClass("ghost", "h-11 px-5 text-[14px]")}>
              {c.cta} <span aria-hidden>→</span>
            </PendingLink>
          </div>
        </section>
      ))}
      </div>
    </main>
  );
}
