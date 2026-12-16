"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { saveRegistrationSettings } from "@/app/registration-actions";
import { buttonClass } from "@/components/ui/button-class";
import { inputClass } from "@/components/ui/field";
import { ImageUpload } from "./image-upload";
import { FIELD_TYPES, HAS_OPTIONS, type RegField, type RegFieldType, type RegMode } from "@/lib/registration";

// datetime-local works in local time; Dhaka is UTC+6 with no DST.
const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() + 6 * 3600e3).toISOString().slice(0, 16) : "");
const fromLocal = (v: string) => (v ? `${v}:00+06:00` : null);
const newId = () => Math.random().toString(36).slice(2, 9);

type S = {
  reg_mode: RegMode;
  reg_opens_at: string | null;
  reg_closes_at: string | null;
  reg_capacity: number | null;
  reg_intro: string;
  reg_fields: RegField[];
  reg_payment: boolean;
  reg_banner: string | null;
  team_mode: boolean;
  team_min: number;
  team_max: number;
  guest_access_days: number;
  guest_delete_at: string | null;
};

const MODES: [RegMode, string, string][] = [
  ["off", "Off", "No Register button. The link shows “not available”."],
  ["members", "Members only", "People must sign in with an SSA account."],
  ["anyone", "Anyone", "No account needed; they enter name and email."],
];

export function RegistrationBuilder({ eventId, slug, userId, coverUrl, eventEnd, initial }: { eventId: string; slug: string; userId: string; coverUrl: string | null; eventEnd: string | null; initial: S }) {
  const router = useRouter();
  const [s, setS] = useState<S>(initial);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  const link = `${origin}/events/${slug}/register`;

  const set = <K extends keyof S>(k: K, v: S[K]) => {
    setS((x) => ({ ...x, [k]: v }));
    setDirty(true);
    setMsg(null);
  };
  const setField = (i: number, patch: Partial<RegField>) => set("reg_fields", s.reg_fields.map((f, j) => (j === i ? { ...f, ...patch } : f)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= s.reg_fields.length) return;
    const next = [...s.reg_fields];
    [next[i], next[j]] = [next[j], next[i]];
    set("reg_fields", next);
  };

  const save = () =>
    start(async () => {
      const res = await saveRegistrationSettings({ eventId, ...s });
      setMsg(res.ok ? { ok: true, text: "Saved." } : { ok: false, text: res.error });
      if (res.ok) {
        setDirty(false);
        router.refresh();
      }
    });

  return (
    <div className="space-y-6">
      <div className="sticky top-14 z-30 -mx-1 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper/95 px-1 py-3 backdrop-blur">
        <p className={`text-[14px] ${msg ? (msg.ok ? "text-ok" : "text-signal") : "text-mute"}`} role="status">
          {msg?.text ?? (dirty ? "You have unsaved changes." : "No changes yet.")}
        </p>
        <button type="button" onClick={save} disabled={pending || !dirty} className={buttonClass("primary", "h-10")}>
          {pending && <span className="spinner" />} {pending ? "Saving…" : "Save registration"}
        </button>
      </div>

      <section className="rounded-md border border-line bg-card p-5">
        <h2 className="text-lg font-semibold">Who can register</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {MODES.map(([v, label, text]) => (
            <label key={v} className={`cursor-pointer rounded-md border p-3 ${s.reg_mode === v ? "border-ink bg-paper" : "border-line"}`}>
              <span className="flex items-center gap-2 font-semibold">
                <input type="radio" checked={s.reg_mode === v} onChange={() => set("reg_mode", v)} className="accent-[var(--color-signal)]" />
                {label}
              </span>
              <span className="mt-1 block text-[13px] text-mute">{text}</span>
            </label>
          ))}
        </div>
        {s.reg_mode !== "off" && (
          <>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <L label="Opens (optional)">
                <input type="datetime-local" value={toLocal(s.reg_opens_at)} onChange={(e) => set("reg_opens_at", fromLocal(e.target.value))} className={inputClass} />
              </L>
              <L label="Closes (optional)">
                <input type="datetime-local" value={toLocal(s.reg_closes_at)} onChange={(e) => set("reg_closes_at", fromLocal(e.target.value))} className={inputClass} />
              </L>
              <L label="Seat limit (optional)">
                <input type="number" min={1} value={s.reg_capacity ?? ""} onChange={(e) => set("reg_capacity", e.target.value ? Number(e.target.value) : null)} className={inputClass} />
              </L>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-2 rounded-md bg-paper-2 px-4 py-3 text-[14px]">
              <span className="font-semibold">Direct link:</span>
              <code className="break-all">{link}</code>
              <button type="button" onClick={() => navigator.clipboard?.writeText(link)} className="ml-auto border border-line px-2.5 py-1 text-[12px] hover:border-ink">
                Copy link
              </button>
            </div>
          </>
        )}
      </section>

      {s.reg_mode !== "off" && (
        <>
          <section className="rounded-md border border-line bg-card p-5">
            <h2 className="text-lg font-semibold">Form banner</h2>
            <p className="mt-1 text-[13px] text-mute">A wide image at the top of the form. {coverUrl ? "Leave empty to use the event's cover photo." : ""}</p>
            <div className="mt-3 max-w-md">
              <ImageUpload value={s.reg_banner} onChange={(v) => set("reg_banner", v ?? null)} userId={userId} aspect="aspect-[21/8]" />
            </div>
          </section>

          <section className="rounded-md border border-line bg-card p-5">
            <h2 className="text-lg font-semibold">Form description</h2>
            <p className="mt-1 text-[13px] text-mute">Shown above the form. Put the fee, the bKash number and any instructions here.</p>
            <textarea value={s.reg_intro} onChange={(e) => set("reg_intro", e.target.value)} rows={4} className={`${inputClass} mt-3 h-auto py-3`} placeholder={"Fee: 200 BDT\nSend Money to bKash 01XXXXXXXXX (Personal), then enter your transaction ID below."} />
            <label className="mt-4 flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={s.reg_payment} onChange={(e) => set("reg_payment", e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--color-signal)]" />
              <span>
                <span className="font-semibold">Ask for a bKash transaction ID</span>
                <span className="block text-[13px] text-mute">Adds a required “Transaction ID” box. New registrations wait as “Payment to verify” until you confirm them.</span>
              </span>
            </label>
          </section>

          <section className="rounded-md border border-line bg-card p-5">
            <h2 className="text-lg font-semibold">Teams</h2>
            <label className="mt-3 flex cursor-pointer items-start gap-3">
              <input type="checkbox" checked={s.team_mode} onChange={(e) => set("team_mode", e.target.checked)} className="mt-1 h-4 w-4 accent-[var(--color-signal)]" />
              <span>
                <span className="font-semibold">This event allows teams</span>
                <span className="block text-[13px] text-mute">Everyone registers on their own. Once you confirm them, they get a dashboard where one person creates a team and shares its 7-character code, and teammates join with it.</span>
              </span>
            </label>
            {s.team_mode && (
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-semibold">Smallest team</span>
                  <input type="number" min={1} max={20} value={s.team_min} onChange={(e) => set("team_min", Math.max(1, Number(e.target.value) || 1))} className={inputClass} />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-semibold">Largest team</span>
                  <input type="number" min={1} max={20} value={s.team_max} onChange={(e) => set("team_max", Math.max(1, Number(e.target.value) || 1))} className={inputClass} />
                </label>
              </div>
            )}
            <div className="mt-6 border-t border-line pt-5">
              <h3 className="font-semibold">Temporary (guest) accounts</h3>
              <p className="mt-1 text-[13px] text-mute">People without an SSA account get a temporary one when you confirm them. You decide when they are deleted. They are never deleted before the event is over, even if a date below is earlier.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-semibold">Delete on this date (optional)</span>
                  <input type="datetime-local" value={toLocal(s.guest_delete_at)} onChange={(e) => set("guest_delete_at", fromLocal(e.target.value))} className={inputClass} />
                </label>
                <label className={`block ${s.guest_delete_at ? "opacity-50" : ""}`}>
                  <span className="mb-1.5 block text-[13px] font-semibold">Otherwise, days after the event</span>
                  <input type="number" min={1} max={365} disabled={!!s.guest_delete_at} value={s.guest_access_days} onChange={(e) => set("guest_access_days", Math.max(1, Number(e.target.value) || 1))} className={inputClass} />
                </label>
              </div>
              <p className="mt-3 rounded-md bg-paper-2 px-3.5 py-2.5 text-[13.5px]">{guestDeleteText(s, eventEnd)}</p>
            </div>
          </section>

          <section className="rounded-md border border-line bg-card p-5">
            <h2 className="text-lg font-semibold">Questions</h2>
            <p className="mt-1 text-[13px] text-mute">{s.reg_mode === "anyone" ? "Name and email are always asked first." : "Name and email come from the member's account."} Add any other questions below.</p>
            <ol className="mt-4 space-y-3">
              {s.reg_fields.map((f, i) => (
                <li key={f.id} className="rounded-md border border-line bg-paper p-4">
                  <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
                    <input value={f.label} onChange={(e) => setField(i, { label: e.target.value })} placeholder="Question" className={inputClass} />
                    <select value={f.type} onChange={(e) => setField(i, { type: e.target.value as RegFieldType, options: HAS_OPTIONS.includes(e.target.value as RegFieldType) ? (f.options?.length ? f.options : ["", ""]) : undefined })} className={inputClass}>
                      {Object.entries(FIELD_TYPES).map(([v, l]) => (
                        <option key={v} value={v}>{l}</option>
                      ))}
                    </select>
                  </div>
                  <input value={f.help ?? ""} onChange={(e) => setField(i, { help: e.target.value })} placeholder="Help text (optional)" className={`${inputClass} mt-3 h-10 text-[14px]`} />
                  {HAS_OPTIONS.includes(f.type) && (
                    <div className="mt-3 space-y-2">
                      {(f.options ?? []).map((o, k) => (
                        <div key={k} className="flex gap-2">
                          <input value={o} onChange={(e) => setField(i, { options: (f.options ?? []).map((x, m) => (m === k ? e.target.value : x)) })} placeholder={`Option ${k + 1}`} className={`${inputClass} h-10 text-[14px]`} />
                          <button type="button" onClick={() => setField(i, { options: (f.options ?? []).filter((_, m) => m !== k) })} className="border border-line px-2 text-[12px] hover:border-signal hover:text-signal" aria-label="Remove option">✕</button>
                        </div>
                      ))}
                      <button type="button" onClick={() => setField(i, { options: [...(f.options ?? []), ""] })} className="text-[13px] font-semibold underline underline-offset-4 hover:text-signal">+ Add option</button>
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <label className="mr-auto flex cursor-pointer items-center gap-2 text-[14px]">
                      <input type="checkbox" checked={f.required} onChange={(e) => setField(i, { required: e.target.checked })} className="h-4 w-4 accent-[var(--color-signal)]" />
                      Required
                    </label>
                    <button type="button" onClick={() => move(i, -1)} className="h-9 border border-line px-2 text-[12px] hover:border-ink" aria-label="Move up">↑</button>
                    <button type="button" onClick={() => move(i, 1)} className="h-9 border border-line px-2 text-[12px] hover:border-ink" aria-label="Move down">↓</button>
                    <button type="button" onClick={() => set("reg_fields", s.reg_fields.filter((_, j) => j !== i))} className="h-9 border border-line px-2 text-[12px] text-signal hover:border-signal">Remove</button>
                  </div>
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => set("reg_fields", [...s.reg_fields, { id: newId(), type: "short", label: "", required: false }])} className={buttonClass("ghost", "mt-4 h-10")}>
              + Add question
            </button>
          </section>
        </>
      )}
    </div>
  );
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold">{label}</span>
      {children}
    </label>
  );
}

function guestDeleteText(s: { guest_delete_at: string | null; guest_access_days: number }, eventEnd: string | null) {
  const fmt = (d: Date) => d.toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" });
  if (!eventEnd) return s.guest_delete_at ? `Guest accounts will be deleted after ${fmt(new Date(s.guest_delete_at))}.` : "This event has no date yet, so guest accounts are kept until you set a delete date.";
  const end = new Date(eventEnd).getTime();
  const at = s.guest_delete_at ? Math.max(end, new Date(s.guest_delete_at).getTime()) : end + s.guest_access_days * 86400e3;
  const pushed = s.guest_delete_at && new Date(s.guest_delete_at).getTime() < end;
  return `Guest accounts will be deleted after ${fmt(new Date(at))} (cleanup runs daily at 9:15 AM).${pushed ? " Your date was before the event ends, so it moves to the end." : ""}`;
}
