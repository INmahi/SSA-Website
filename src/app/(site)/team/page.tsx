import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button-class";
import { PageHead } from "@/components/site/page-head";
import { getTeam } from "@/lib/data";
import { initials } from "@/lib/format";
import { mediaUrl } from "@/lib/storage";
import type { TeamMember } from "@/lib/types";

export const revalidate = 600;
export const metadata: Metadata = { title: "Team", description: "The people who run SUST Science Arena." };

/** Wings in the order of the committee list. Co-ordinator roles become their wing's name. */
function wingOf(role: string) {
  return role.replace(/^Co-ordinator of\s+/i, "").trim();
}

function Person({ m, i, showRole }: { m: TeamMember; i: number; showRole: boolean }) {
  return (
    <li className="group p-0" data-reveal style={{ "--reveal-i": i % 6 } as React.CSSProperties}>
      <div className="relative aspect-square overflow-hidden rounded-xl bg-paper-2">
        {m.photo_url ? (
          <Image
            src={mediaUrl(m.photo_url)!}
            alt={m.name}
            fill
            sizes="(min-width:1024px) 14vw, 30vw"
            className="object-cover object-[50%_22%] transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="display absolute inset-0 flex items-center justify-center text-2xl text-ink/25 md:text-3xl">{initials(m.name)}</span>
        )}
      </div>
      <p className="headline mt-3 text-[15px] leading-snug md:text-[17px]">{m.name}</p>
      {showRole && <p className="mt-0.5 text-[12.5px] leading-snug text-signal md:text-[13px]">{m.role}</p>}
    </li>
  );
}

export default async function TeamPage() {
  const team = await getTeam();
  const exec = team.filter((m) => m.team_group !== "member");
  const wings: [string, TeamMember[]][] = [];
  for (const m of team.filter((m) => m.team_group === "member")) {
    const w = wingOf(m.role);
    const last = wings[wings.length - 1];
    if (last && last[0] === w) last[1].push(m);
    else wings.push([w, [m]]);
  }
  return (
    <main className="pb-24">
      <PageHead
        n="02"
        kicker="Team"
        title="21st Executive Committee"
        intro="The students who run SUST Science Arena this year."
      />
      <div className="mx-auto mt-2 max-w-[1440px] px-5 md:mt-4 md:px-10">
        {team.length === 0 ? (
          <div className="pt-6">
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
          <>
            {exec.length > 0 && <Wing title="Executive committee" list={exec} showRole />}
            {wings.map(([w, list]) => (
              <Wing key={w} title={w} list={list} showRole={false} />
            ))}
          </>
        )}
        <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-md border border-line bg-card px-5 py-5 md:px-8 md:py-6" data-reveal>
          <div>
            <h2 className="headline text-xl md:text-2xl">Our respected alumni</h2>
            <p className="mt-1 text-[14.5px] text-ink-2">Meet the previous executive committees who built SUST Science Arena.</p>
          </div>
          <Link href="/alumni" className={buttonClass("ink")}>
            View alumni
          </Link>
        </section>
      </div>
    </main>
  );
}

function Wing({ title, list, showRole }: { title: string; list: TeamMember[]; showRole: boolean }) {
  return (
    <section className="grid gap-4 border-t border-line py-7 first:border-t-0 md:grid-cols-12 md:gap-6 md:py-9" data-reveal>
      <h2 className="headline text-xl md:col-span-3 md:text-2xl">{title}</h2>
      <ul className="grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 md:col-span-9 lg:grid-cols-6">
        {list.map((m, i) => (
          <Person key={m.id} m={m} i={i} showRole={showRole} />
        ))}
      </ul>
    </section>
  );
}
