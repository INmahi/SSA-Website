import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/site/page-head";
import { getAlumniContent } from "@/lib/data";
import { parseMembers } from "@/lib/alumni-data";

export const revalidate = 600;
export const metadata: Metadata = { title: "Alumni", description: "Past executive committees of SUST Science Arena." };

export default async function AlumniPage() {
  const c = await getAlumniContent();
  return (
    <main className="pb-24">
      <PageHead title="Alumni" intro={c.intro} />
      <div className="mx-auto mt-8 max-w-[1100px] px-5 md:mt-12 md:px-10">
        <ul className="space-y-3 md:space-y-4">
          {c.committees.map((cm, i) => {
            const groups = parseMembers(cm.members);
            const count = groups.reduce((n, g) => n + g.names.length, 0);
            const lead = groups.find((g) => /^president$/i.test(g.role))?.names[0]?.name;
            return (
              <li key={cm.title + i} data-reveal style={{ "--reveal-i": i % 6 } as React.CSSProperties}>
                <details className="alumni-capsule group overflow-hidden rounded-md border border-line bg-card transition-colors hover:border-ink/30 open:bg-paper">
                  <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 md:gap-6 md:px-8 md:py-5 [&::-webkit-details-marker]:hidden">
                    <span className="display shrink-0 text-[2rem] leading-none text-signal md:text-[2.6rem]">{cm.title.match(/^\d+/)?.[0] ?? "•"}</span>
                    <span className="min-w-0 flex-1">
                      <span className="headline block text-[17px] leading-tight md:text-[22px]">{cm.title}</span>
                      <span className="mt-1 block text-[13px] text-mute md:text-[14px]">
                        {[cm.date, lead && `President: ${lead}`, count > 0 && `${count} members`].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line transition-transform duration-300 group-open:rotate-180 group-open:bg-ink group-open:text-paper"
                    >
                      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 6l4.5 4.5L12.5 6" /></svg>
                    </span>
                  </summary>
                  <div className="border-t border-line px-5 pb-6 pt-5 md:px-8 md:pb-8">
                    {groups.length === 0 ? (
                      <p className="text-mute">Member list coming soon.</p>
                    ) : (
                      <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
                        {groups.map((g, k) => (
                          <div key={g.role + k} className="min-w-0">
                            <dt className="text-[12px] font-semibold uppercase tracking-[0.06em] text-signal">{g.role}</dt>
                            {g.names.map((n) => (
                              <dd key={n.name} className="mt-0.5 text-[15px] leading-snug">
                                {n.name}
                                {n.dept && <span className="ml-1.5 text-[12.5px] text-mute">{n.dept}</span>}
                              </dd>
                            ))}
                          </div>
                        ))}
                      </dl>
                    )}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
        <p className="mt-10 text-[15px] text-ink-2">
          Looking for the people running the club now?{" "}
          <Link href="/team" className="font-semibold underline underline-offset-4 hover:text-signal">
            Meet the current committee
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
