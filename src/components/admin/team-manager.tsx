"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteMember, saveMember, type MemberInput } from "@/app/admin-actions";
import { buttonClass } from "@/components/ui/button-class";
import { inputClass } from "@/components/ui/field";
import { mediaUrl } from "@/lib/storage";
import { ImageUpload } from "./image-upload";

const GROUPS = [
  ["advisor", "Advisor"],
  ["executive", "Executive committee"],
  ["member", "Assistant or co-ordinator"],
];

const blank: MemberInput = { name: "", role: "", team_group: "executive", department: "", session: "", photo_url: null, sort: 100, active: true };

export function TeamManager({ userId, members }: { userId: string; members: (MemberInput & { id: string })[] }) {
  const [editing, setEditing] = useState<MemberInput | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  const save = () =>
    start(async () => {
      if (!editing) return;
      setErr(null);
      const res = await saveMember(editing);
      if (!res.ok) return setErr(res.error);
      setEditing(null);
      router.refresh();
    });

  const remove = (id: string) =>
    start(async () => {
      if (!confirm("Remove this person from the committee page?")) return;
      const res = await deleteMember(id);
      if (!res.ok) setErr(res.error);
      setEditing(null);
      router.refresh();
    });

  const set = <K extends keyof MemberInput>(k: K, v: MemberInput[K]) => setEditing((x) => (x ? { ...x, [k]: v } : x));

  return (
    <div>
      <button type="button" onClick={() => setEditing({ ...blank, sort: (members.at(-1)?.sort ?? 90) + 10 })} className={buttonClass("primary", "h-10 mb-6")}>
        + Add person
      </button>

      {editing && (
        <div className="mb-8 border border-ink bg-card p-5">
          <p className="headline mb-4 text-xl">{editing.id ? `Edit ${editing.name}` : "New person"}</p>
          <div className="grid gap-5 md:grid-cols-[180px_1fr]">
            <ImageUpload value={editing.photo_url} onChange={(v) => set("photo_url", v)} userId={userId} aspect="aspect-square" label="Photo" />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block"><span className="mb-1 block text-[13px] font-semibold">Name</span><input value={editing.name} onChange={(e) => set("name", e.target.value)} className={inputClass} /></label>
              <label className="block"><span className="mb-1 block text-[13px] font-semibold">Role</span><input value={editing.role} onChange={(e) => set("role", e.target.value)} placeholder="e.g. General Secretary" className={inputClass} /></label>
              <label className="block"><span className="mb-1 block text-[13px] font-semibold">Group</span>
                <select value={editing.team_group} onChange={(e) => set("team_group", e.target.value)} className={inputClass}>
                  {GROUPS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
              <label className="block"><span className="mb-1 block text-[13px] font-semibold">Order (lower shows first)</span><input type="number" value={editing.sort} onChange={(e) => set("sort", Number(e.target.value))} className={inputClass} /></label>
              <label className="block"><span className="mb-1 block text-[13px] font-semibold">Department</span><input value={editing.department} onChange={(e) => set("department", e.target.value)} className={inputClass} /></label>
              <label className="block"><span className="mb-1 block text-[13px] font-semibold">Session</span><input value={editing.session} onChange={(e) => set("session", e.target.value)} placeholder="e.g. 2021-22" className={inputClass} /></label>
              <label className="flex items-center gap-2 text-[14px] sm:col-span-2">
                <input type="checkbox" checked={editing.active} onChange={(e) => set("active", e.target.checked)} className="h-4 w-4 accent-[var(--color-signal)]" /> Show on the Team page
              </label>
            </div>
          </div>
          {err && <p className="mt-3 text-[14px] text-signal" role="alert">{err}</p>}
          <div className="mt-5 flex flex-wrap gap-2">
            <button type="button" onClick={save} disabled={pending} className={buttonClass("primary", "h-10")}>{pending && <span className="spinner" />} Save</button>
            <button type="button" onClick={() => setEditing(null)} className={buttonClass("ghost", "h-10")}>Cancel</button>
            {editing.id && <button type="button" onClick={() => remove(editing.id!)} disabled={pending} className={buttonClass("danger", "h-10 ml-auto")}>Remove</button>}
          </div>
        </div>
      )}

      {members.length === 0 ? (
        <p className="text-ink-2">No one yet. Add the current committee with the button above.</p>
      ) : (
        GROUPS.map(([g, label]) => {
          const list = members.filter((m) => m.team_group === g);
          if (!list.length) return null;
          return (
            <section key={g} className="mb-8">
              <h2 className="mb-2 text-[13px] font-semibold uppercase tracking-[0.06em] text-mute">{label}</h2>
              <ul className="border-t border-line">
                {list.map((m) => (
                  <li key={m.id}>
                    <button type="button" onClick={() => setEditing(m)} className="flex w-full items-center gap-4 border-b border-line px-1 py-3 text-left hover:bg-paper-2">
                      <span className="h-10 w-10 shrink-0 overflow-hidden bg-paper-2">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {m.photo_url && <img src={mediaUrl(m.photo_url)!} alt="" className="h-full w-full object-cover" />}
                      </span>
                      <span className="flex-1">
                        <span className="block font-semibold">{m.name}</span>
                        <span className="text-[13px] text-mute">{m.role}{m.department ? ` · ${m.department}` : ""}</span>
                      </span>
                      {!m.active && <span className="bg-paper-2 px-2 py-0.5 text-[12px]">Hidden</span>}
                      <span className="text-[13px] text-mute">Edit</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
