"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createTeam, joinTeam, leaveTeam, removeTeamMember } from "@/app/team-actions";
import { CopyNumber } from "@/components/events/copy-number";

export type Team = { id: string; name: string; code: string; is_leader: boolean; members: { reg_id: string; name: string; leader: boolean }[] };

export function TeamPanel({ eventId, team, min, max }: { eventId: string; team: Team | null; min: number; max: number }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const act = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      setErr(null);
      const res = await fn();
      if (!res.ok) setErr(res.error ?? "Something went wrong.");
      router.refresh();
    });

  if (team) {
    const n = team.members.length;
    return (
      <div className="mt-6 grid gap-6 md:grid-cols-[1fr_auto]">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-mute">Your team</p>
          <p className="headline mt-1 text-2xl">{team.name}</p>
          <div className="mt-3 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-mute">
            <span>
              <span className="text-ink">{n}</span> / {max} members
            </span>
            {n < min && <span className="text-[#b26b00]">needs at least {min}</span>}
          </div>
          <div className="mt-2 flex max-w-[280px] gap-[3px]">
            {Array.from({ length: max }).map((_, i) => (
              <span key={i} className="lab-tick" data-on={i < n || undefined} />
            ))}
          </div>
          <ul className="mt-5 border-t border-line">
            {team.members.map((m) => (
              <li key={m.reg_id} className="flex items-center justify-between gap-3 border-b border-line py-2.5 text-[15px]">
                <span>
                  {m.name}
                  {m.leader && <span className="lab-req">leader</span>}
                </span>
                {team.is_leader && !m.leader && (
                  <button type="button" disabled={pending} onClick={() => act(() => removeTeamMember(m.reg_id))} className="text-[13px] text-mute underline underline-offset-4 hover:text-signal">
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
          <button
            type="button"
            disabled={pending}
            onClick={() => act(() => leaveTeam(eventId))}
            className="mt-4 text-[13px] text-mute underline underline-offset-4 hover:text-signal"
          >
            {team.is_leader && n === 1 ? "Close this team" : "Leave team"}
          </button>
        </div>
        <div className="slip self-start md:min-w-[260px]">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-white/70">Team code</p>
          <CopyNumber value={team.code} />
          <p className="mt-3 max-w-[30ch] text-[13px] text-white/75">{n < max ? "Share this code with your teammates. They enter it on their dashboard to join." : "Your team is full."}</p>
        </div>
        {err && <p className="text-[14px] text-signal md:col-span-2" role="alert">{err}</p>}
      </div>
    );
  }

  return (
    <div className="mt-6">
      <p className="text-[14.5px] text-ink-2">
        This event is played in teams of {min === max ? min : `${min} to ${max}`}. One person creates the team and shares its code; everyone else joins with it.
      </p>
      <div className="mt-5 grid gap-px overflow-hidden border border-line bg-line md:grid-cols-2">
        <form
          className="bg-card/90 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            act(() => createTeam(eventId, name));
          }}
        >
          <p className="font-semibold">Create a team</p>
          <p className="mt-1 text-[13px] text-mute">You become the team leader and get a 7-character code.</p>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Team name" className="lab-input mt-3" />
          <button type="submit" disabled={pending || name.trim().length < 2} className="lab-submit mt-5 !h-11 w-full">
            <span>Create team</span>
          </button>
        </form>
        <form
          className="bg-card/90 p-5"
          onSubmit={(e) => {
            e.preventDefault();
            act(() => joinTeam(code));
          }}
        >
          <p className="font-semibold">Join a team</p>
          <p className="mt-1 text-[13px] text-mute">Enter the code your team leader shared.</p>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 7))}
            placeholder="ABC2DEF"
            autoCapitalize="characters"
            className="lab-input mt-3 font-mono text-xl uppercase tracking-[0.35em]"
          />
          <button type="submit" disabled={pending || code.length !== 7} className="lab-submit mt-5 !h-11 w-full">
            <span>Join team</span>
          </button>
        </form>
      </div>
      {err && <p className="mt-3 text-[14px] text-signal" role="alert">{err}</p>}
    </div>
  );
}
