"use client";
import { useState, useTransition } from "react";
import { submitRegistration } from "@/app/registration-actions";
import { buttonClass } from "@/components/ui/button-class";
import { inputClass } from "@/components/ui/field";
import type { RegField } from "@/lib/registration";

type Answers = Record<string, string | string[]>;

export function RegistrationForm({ eventId, fields, payment, member }: { eventId: string; fields: RegField[]; payment: boolean; member: { name: string; email: string } | null }) {
  const [name, setName] = useState(member?.name ?? "");
  const [email, setEmail] = useState(member?.email ?? "");
  const [answers, setAnswers] = useState<Answers>({});
  const [txid, setTxid] = useState("");
  const [website, setWebsite] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const set = (id: string, v: string | string[]) => setAnswers((a) => ({ ...a, [id]: v }));

  if (done)
    return (
      <div className="rounded-md border border-signal/30 bg-[color-mix(in_srgb,var(--color-signal)_7%,transparent)] p-6" role="status">
        <p className="headline text-2xl">You&apos;re registered. Thank you!</p>
        <p className="mt-2 text-ink-2">
          {payment
            ? "We'll check your bKash transaction ID and confirm your seat. Keep your transaction ID until the event."
            : "We've saved your registration. See you at the event!"}
        </p>
      </div>
    );

  const submit = () =>
    start(async () => {
      setErr(null);
      for (const f of fields) {
        const v = answers[f.id];
        if (f.required && (!v || (Array.isArray(v) ? v.length === 0 : !v.trim()))) return setErr(`Please answer “${f.label}”.`);
      }
      const res = await submitRegistration({ eventId, name, email, answers, txid, website });
      if (!res.ok) return setErr(res.error);
      setDone(true);
    });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="reg-form space-y-7"
    >
      {member ? (
        <p className="rounded-md bg-paper-2 px-4 py-3 text-[14px]">
          Registering as <strong>{member.name || member.email}</strong> ({member.email})
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          <Q label="Full name" required>
            <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={120} autoComplete="name" className={inputClass} />
          </Q>
          <Q label="Email" required>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" className={inputClass} />
          </Q>
        </div>
      )}

      {fields.map((f) => (
        <Q key={f.id} label={f.label} help={f.help} required={f.required}>
          <Input f={f} value={answers[f.id]} onChange={(v) => set(f.id, v)} />
        </Q>
      ))}

      {payment && (
        <Q label="bKash transaction ID" help="Send the fee using the details above, then paste the transaction ID (TrxID) from your bKash message." required>
          <input value={txid} onChange={(e) => setTxid(e.target.value)} required maxLength={80} className={`${inputClass} font-mono uppercase`} />
        </Q>
      )}

      {/* Honeypot: hidden from people, bots fill it. */}
      <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} name="website" aria-hidden className="absolute left-[-9999px] h-0 w-0 opacity-0" />

      {err && (
        <p className="text-[14px] text-signal" role="alert">
          {err}
        </p>
      )}
      <button type="submit" disabled={pending} className={buttonClass("primary", "h-12 w-full rounded-md px-7 sm:w-auto")}>
        {pending && <span className="spinner" />} {pending ? "Submitting…" : "Submit registration"}
      </button>
    </form>
  );
}

function Q({ label, help, required, children }: { label: string; help?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="reg-q">
      <p className="reg-q-label mb-1.5 text-[14.5px] font-semibold">
        {label}
        {required && <span className="text-signal"> *</span>}
      </p>
      {help && <p className="mb-2 text-[13px] text-mute">{help}</p>}
      {children}
    </div>
  );
}

function Input({ f, value, onChange }: { f: RegField; value: string | string[] | undefined; onChange: (v: string | string[]) => void }) {
  const s = typeof value === "string" ? value : "";
  switch (f.type) {
    case "long":
      return <textarea value={s} onChange={(e) => onChange(e.target.value)} rows={4} maxLength={3000} className={`${inputClass} h-auto py-3`} />;
    case "email":
      return <input type="email" value={s} onChange={(e) => onChange(e.target.value)} className={inputClass} />;
    case "phone":
      return <input type="tel" inputMode="tel" value={s} onChange={(e) => onChange(e.target.value)} maxLength={20} className={inputClass} />;
    case "number":
      return <input type="number" value={s} onChange={(e) => onChange(e.target.value)} className={inputClass} />;
    case "date":
      return <input type="date" value={s} onChange={(e) => onChange(e.target.value)} className={inputClass} />;
    case "dropdown":
      return (
        <select value={s} onChange={(e) => onChange(e.target.value)} className={inputClass}>
          <option value="">Choose…</option>
          {(f.options ?? []).map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      );
    case "choice":
      return (
        <div className="space-y-2">
          {(f.options ?? []).map((o) => (
            <label key={o} className="flex cursor-pointer items-center gap-3 text-[15px]">
              <input type="radio" name={f.id} checked={s === o} onChange={() => onChange(o)} className="h-4 w-4 accent-[var(--color-signal)]" />
              {o}
            </label>
          ))}
        </div>
      );
    case "multi": {
      const arr = Array.isArray(value) ? value : [];
      return (
        <div className="space-y-2">
          {(f.options ?? []).map((o) => (
            <label key={o} className="flex cursor-pointer items-center gap-3 text-[15px]">
              <input
                type="checkbox"
                checked={arr.includes(o)}
                onChange={(e) => onChange(e.target.checked ? [...arr, o] : arr.filter((x) => x !== o))}
                className="h-4 w-4 accent-[var(--color-signal)]"
              />
              {o}
            </label>
          ))}
        </div>
      );
    }
    default:
      return <input value={s} onChange={(e) => onChange(e.target.value)} maxLength={300} className={inputClass} />;
  }
}
