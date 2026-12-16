import type { Metadata } from "next";
import Image from "next/image";
import { PageHead } from "@/components/site/page-head";
import { getTeam } from "@/lib/data";
import { initials } from "@/lib/format";
import { mediaUrl } from "@/lib/storage";
import type { TeamMember } from "@/lib/types";

export const revalidate = 600;
export const metadata: Metadata = { title: "Team", description: "The people who run SUST Science Arena." };

const GROUPS: { id: string; title: string }[] = [
  { id: "advisor", title: "Advisors" },
  { id: "executive", title: "Executive committee" },
  { id: "member", title: "Executive members" },
];

function Person({ m, i }: { m: TeamMember; i: number }) {
  return (
    <li className="group border-b border-r border-line p-5" data-reveal style={{ "--reveal-i": i % 6 } as React.CSSProperties}>
      <div className="relative aspect-square overflow-hidden bg-paper-2">
        {m.photo_url ? (
          <Image src={mediaUrl(m.photo_url)!} alt={m.name} fill sizes="(min-width:1024px) 20vw, 50vw" className="object-cover grayscale transition duration-500 group-hover:grayscale-0" />
        ) : (
          <span className="display absolute inset-0 flex items-center justify-center text-5xl text-ink/25">{initials(m.name)}</span>
        )}
      </div>
      <p className="eyebrow mt-4 !text-signal">{m.role}</p>
      <p className="headline mt-1 text-lg">{m.name}</p>
      {(m.department || m.session) && (
        <p className="mt-1 text-[13px] text-mute">{[m.department, m.session && `Session ${m.session}`].filter(Boolean).join(" · ")}</p>
      )}
    </li>
  );
}

export default async function TeamPage() {
  const team = await getTeam();
  return (
    <main className="pb-24">
      <PageHead
        n="02"
        kicker="Team"
        title="The people."
        intro="SUST Science Arena is run by students, with faculty advisors. Committees change each year."
      />
      <div className="mx-auto mt-16 max-w-[1440px] px-5 md:px-10">
        {team.length === 0 ? (
          <div className="border-t border-ink pt-6">
            <p className="headline max-w-2xl text-2xl">The roster for the current committee is being updated.</p>
            <p className="mt-3 text-ink-2">
              Meanwhile, follow{" "}
              <a className="underline underline-offset-4 hover:text-signal" href="https://www.facebook.com/SUSTScienceArena" target="_blank" rel="noopener noreferrer">
                our Facebook page
              </a>{" "}
              for committee announcements.
            </p>
          </div>
        ) : (
          GROUPS.map((g) => {
            const list = team.filter((m) => m.team_group === g.id);
            if (!list.length) return null;
            return (
              <section key={g.id} className="mb-16 grid gap-6 border-t border-ink pt-4 md:grid-cols-12">
                <h2 className="headline text-2xl md:col-span-3">{g.title}</h2>
                <ul className="grid grid-cols-2 border-l border-t border-line sm:grid-cols-3 md:col-span-9 lg:grid-cols-4">
                  {list.map((m, i) => (
                    <Person key={m.id} m={m} i={i} />
                  ))}
                </ul>
              </section>
            );
          })
        )}
      </div>
    </main>
  );
}
