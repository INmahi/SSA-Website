import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/data";
import { formatDate, formatDateRange } from "@/lib/format";
import { RegSolar } from "@/components/events/reg-solar";
import { TeamPanel, type Team } from "@/components/dashboard/team-panel";

export const metadata: Metadata = { title: "My events" };
export const dynamic = "force-dynamic";

type Ev = { id: string; title: string; slug: string; starts_at: string | null; ends_at: string | null; location: string | null; team_mode: boolean; team_min: number; team_max: number; guest_access_days: number; guest_delete_at: string | null };
type Reg = { id: string; status: string; created_at: string; events: Ev | null };

const STATUS: Record<string, [string, string]> = {
  pending: ["Payment being checked", "text-[#b26b00]"],
  confirmed: ["Confirmed", "text-ok"],
  attended: ["Attended", "text-ok"],
  cancelled: ["Cancelled", "text-mute"],
};

export default async function Dashboard() {
  const { user, profile, supabase } = await getViewer();
  if (!user) redirect("/auth/login?next=/dashboard&mode=code");
  const p = profile as (typeof profile & { is_guest?: boolean; guest_expires_at?: string | null }) | null;

  const { data } = await supabase
    .from("event_registrations")
    .select("id, status, created_at, events(id, title, slug, starts_at, ends_at, location, team_mode, team_min, team_max, guest_access_days, guest_delete_at)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  const regs = ((data ?? []) as unknown as Reg[]).filter((r) => r.events);

  // Guest accounts go only after every event they joined has passed its delete time (same rule as the nightly cleanup).
  let guestUntil: number | null = null;
  let guestUndated = false;
  for (const r of regs) {
    const e = r.events!;
    const endIso = e.ends_at ?? (e.starts_at ? new Date(new Date(e.starts_at).getTime() + 86400e3).toISOString() : null);
    if (!endIso) {
      if (!e.guest_delete_at) guestUndated = true;
      else guestUntil = Math.max(guestUntil ?? 0, new Date(e.guest_delete_at).getTime());
      continue;
    }
    const end = new Date(endIso).getTime();
    const at = e.guest_delete_at ? Math.max(end, new Date(e.guest_delete_at).getTime()) : end + (e.guest_access_days ?? 7) * 86400e3;
    guestUntil = Math.max(guestUntil ?? 0, at);
  }

  const teams = new Map<string, Team | null>();
  await Promise.all(
    regs
      .filter((r) => r.events!.team_mode && (r.status === "confirmed" || r.status === "attended"))
      .map(async (r) => {
        const { data: t } = await supabase.rpc("my_team", { p_event_id: r.events!.id });
        teams.set(r.id, (t as Team | null) ?? null);
      }),
  );

  return (
    <main className="reg-page relative pb-24">
      <div className="reg-bg" aria-hidden>
        <RegSolar />
        <div className="reg-glow" />
      </div>
      <div className="relative z-10 mx-auto max-w-[980px] px-5 pt-[calc(var(--header-h)+2rem)] md:px-8 md:pt-[calc(var(--header-h)+3rem)]">
        <p className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-signal">
          <span className="lab-pulse" aria-hidden /> Participant dashboard
        </p>
        <h1 className="display mt-2 text-4xl leading-[1.02] md:text-6xl">My events</h1>
        <p className="mt-3 text-ink-2">
          Signed in as <strong className="text-ink">{p?.full_name || user.email}</strong> <span className="text-mute">({user.email})</span>
        </p>
        {p?.is_guest && (guestUntil || guestUndated) && (
          <p className="lab-intro mt-6 text-[14.5px] text-ink-2">
            {guestUndated ? (
              <>This is a temporary account for the events below. It stays open until after the event; the organisers will set the date.</>
            ) : (
              <>
                This is a temporary account for the events below. It stays open until <mark className="lab-mark">{formatDate(new Date(guestUntil!).toISOString())}</mark>, then it is removed.
              </>
            )}{" "}
            Your certificate will also be emailed to you.
          </p>
        )}

        {regs.length === 0 ? (
          <div className="mt-12 border-t border-ink pt-8">
            <p className="headline text-2xl">No registrations yet.</p>
            <p className="mt-2 text-ink-2">
              When you register for an event with this email, it shows up here. <Link href="/events" className="font-semibold underline underline-offset-4 hover:text-signal">See events</Link>
            </p>
          </div>
        ) : (
          <ol className="mt-12 space-y-10">
            {regs.map((r, i) => {
              const e = r.events!;
              const [label, tone] = STATUS[r.status] ?? [r.status, "text-mute"];
              const confirmed = r.status === "confirmed" || r.status === "attended";
              return (
                <li key={r.id} className="lab-row-in border-t border-ink pt-6" style={{ ["--i" as string]: i }}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0">
                      <Link href={`/events/${e.slug}`} className="headline text-2xl hover:text-signal md:text-3xl">
                        {e.title}
                      </Link>
                      <p className="mt-1.5 font-mono text-[12.5px] text-mute">
                        {[e.starts_at ? formatDateRange(e.starts_at, e.ends_at) : null, e.location].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <span className={`font-mono text-[11px] uppercase tracking-[0.16em] ${tone}`}>● {label}</span>
                  </div>
                  {e.team_mode &&
                    (confirmed ? (
                      <TeamPanel eventId={e.id} team={teams.get(r.id) ?? null} min={e.team_min} max={e.team_max} />
                    ) : (
                      <p className="mt-5 text-[14px] text-mute">This event is played in teams. You can create or join a team once your registration is confirmed.</p>
                    ))}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </main>
  );
}
