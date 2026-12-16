"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { deleteRegistration, setRegistrationStatus } from "@/app/registration-actions";
import { buttonClass } from "@/components/ui/button-class";
import { inputClass } from "@/components/ui/field";
import { REG_STATUS, answerText, type RegField } from "@/lib/registration";

export type RegRow = { id: string; name: string; email: string; answers: Record<string, unknown>; txid: string | null; status: string; created_at: string; event_teams?: { name: string; code: string } | null };

export function RegistrationTable({ eventId, fields, payment, rows }: { eventId: string; fields: RegField[]; payment: boolean; rows: RegRow[] }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!status || r.status === status) &&
        (!s || [r.name, r.email, r.txid ?? "", ...Object.values(r.answers).map(answerText)].some((x) => x.toLowerCase().includes(s))),
    );
  }, [rows, q, status]);
  const counts = rows.reduce<Record<string, number>>((m, r) => ((m[r.status] = (m[r.status] ?? 0) + 1), m), {});

  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-ink pb-3">
        <div>
          <h2 className="text-xl font-semibold">Registrations ({rows.length})</h2>
          <p className="text-[13px] text-mute">
            {Object.entries(REG_STATUS)
              .filter(([k]) => counts[k])
              .map(([k, l]) => `${l}: ${counts[k]}`)
              .join(" · ") || "No registrations yet."}
          </p>
        </div>
        <a href={`/admin/events/${eventId}/registration/export`} className={buttonClass("ink", "h-10")}>
          Download Excel
        </a>
      </div>
      {rows.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-3">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, transaction ID…" className={`${inputClass} h-10 max-w-sm text-[14px]`} />
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputClass} h-10 !w-auto text-[14px]`}>
            <option value="">All statuses</option>
            {Object.entries(REG_STATUS).map(([k, l]) => (
              <option key={k} value={k}>{l}</option>
            ))}
          </select>
        </div>
      )}
      <ul className="mt-4 space-y-3">
        {list.map((r) => (
          <Row key={r.id} r={r} fields={fields} payment={payment} />
        ))}
      </ul>
    </section>
  );
}

function Row({ r, fields, payment }: { r: RegRow; fields: RegField[]; payment: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const update = (status: string) =>
    start(async () => {
      const res = await setRegistrationStatus(r.id, status);
      if (!res.ok) setErr(res.error);
      else router.refresh();
    });
  return (
    <li className="rounded-md border border-line bg-card">
      <div className="flex flex-wrap items-center gap-3 p-4">
        <button type="button" onClick={() => setOpen((o) => !o)} className="min-w-0 flex-1 text-left">
          <span className="block font-semibold">{r.name}</span>
          <span className="block text-[13px] text-mute">
            {r.email} · {new Date(r.created_at).toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" })}
            {payment && r.txid ? ` · TrxID ${r.txid}` : ""}
            {r.event_teams ? ` · Team ${r.event_teams.name} (${r.event_teams.code})` : ""}
          </span>
        </button>
        {pending && <span className="spinner" />}
        <select value={r.status} onChange={(e) => update(e.target.value)} disabled={pending} className={`${inputClass} h-9 !w-auto text-[13px]`}>
          {Object.entries(REG_STATUS).map(([k, l]) => (
            <option key={k} value={k}>{l}</option>
          ))}
        </select>
      </div>
      {err && <p className="px-4 pb-3 text-[13px] text-signal">{err}</p>}
      {open && (
        <div className="border-t border-line p-4">
          <dl className="grid gap-3 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.id}>
                <dt className="text-[12px] font-semibold uppercase tracking-[0.05em] text-mute">{f.label}</dt>
                <dd className="mt-0.5 whitespace-pre-line text-[14px]">{answerText(r.answers[f.id]) || "—"}</dd>
              </div>
            ))}
          </dl>
          <button
            type="button"
            onClick={() => {
              if (confirm(`Delete ${r.name}'s registration? This can't be undone.`))
                start(async () => {
                  const res = await deleteRegistration(r.id);
                  if (!res.ok) setErr(res.error);
                  else router.refresh();
                });
            }}
            className="mt-4 text-[13px] text-signal underline underline-offset-4"
          >
            Delete registration
          </button>
        </div>
      )}
    </li>
  );
}
