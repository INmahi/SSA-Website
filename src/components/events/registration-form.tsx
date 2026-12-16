"use client";
import { useState, useTransition } from "react";
import { submitRegistration } from "@/app/registration-actions";
import type { RegField } from "@/lib/registration";

type Answers = Record<string, string | string[]>;
type Row = { key: string; label: string; help?: string; required?: boolean; filled: boolean; node: React.ReactNode };

const filledValue = (v: string | string[] | undefined) => (Array.isArray(v) ? v.length > 0 : !!v && v.trim().length > 0);

/**
 * Registration as a lab entry: the event sheet sits on the left (sticky on wide screens) with a
 * live instrument counting answered questions; the questions run down the right as ruled rows.
 */
export function RegistrationForm({
  eventId,
  fields,
  payment,
  member,
  aside,
}: {
  eventId: string;
  fields: RegField[];
  payment: boolean;
  member: { name: string; email: string } | null;
  aside: React.ReactNode;
}) {
  const [name, setName] = useState(member?.name ?? "");
  const [email, setEmail] = useState(member?.email ?? "");
  const [answers, setAnswers] = useState<Answers>({});
  const [txid, setTxid] = useState("");
  const [website, setWebsite] = useState("");
  const [err, setErr] = useState<{ key?: string; text: string } | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const set = (id: string, v: string | string[]) => setAnswers((a) => ({ ...a, [id]: v }));

  const rows: Row[] = [];
  if (!member) {
    rows.push({
      key: "name",
      label: "Full name",
      required: true,
      filled: name.trim().length > 1,
      node: <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={120} autoComplete="name" className="lab-input" placeholder="As it should appear on your certificate" />,
    });
    rows.push({
      key: "email",
      label: "Email",
      required: true,
      filled: /\S+@\S+\.\S+/.test(email),
      node: <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" className="lab-input" placeholder="you@example.com" />,
    });
  }
  for (const f of fields)
    rows.push({ key: f.id, label: f.label, help: f.help, required: f.required, filled: filledValue(answers[f.id]), node: <Input f={f} value={answers[f.id]} onChange={(v) => set(f.id, v)} /> });
  if (payment)
    rows.push({
      key: "txid",
      label: "bKash transaction ID",
      help: "Send the fee using the details on this page, then paste the TrxID from your bKash message.",
      required: true,
      filled: txid.trim().length > 3,
      node: <input value={txid} onChange={(e) => setTxid(e.target.value)} required maxLength={80} className="lab-input font-mono uppercase tracking-[0.12em]" placeholder="e.g. 9BC7XK2LQP" />,
    });

  const total = rows.length;
  const answered = rows.filter((r) => r.filled).length;

  const submit = () =>
    start(async () => {
      setErr(null);
      const missing = rows.find((r) => r.required && !r.filled);
      if (missing) {
        setErr({ key: missing.key, text: `Please answer “${missing.label}”.` });
        document.getElementById(`q-${missing.key}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      const res = await submitRegistration({ eventId, name, email, answers, txid, website });
      if (!res.ok) return setErr({ text: res.error });
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

  return (
    <div className="lab grid gap-10 lg:grid-cols-12 lg:gap-14">
      <aside className="lg:col-span-5">
        <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
          {aside}
          {!done && <Meter answered={answered} total={total} rows={rows} />}
        </div>
      </aside>

      <div className="lg:col-span-7">
        {done ? (
          <Receipt name={member?.name || name} email={member?.email || email} txid={payment ? txid : null} />
        ) : (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            {member && (
              <p className="lab-row-in mb-2 border-b border-line pb-5 text-[14.5px] text-ink-2" style={{ ["--i" as string]: 0 }}>
                Registering as <strong className="text-ink">{member.name || member.email}</strong> <span className="text-mute">({member.email})</span>
              </p>
            )}
            <ol className="lab-rows">
              {rows.map((r, i) => (
                <li
                  key={r.key}
                  id={`q-${r.key}`}
                  className="lab-row lab-row-in"
                  data-filled={r.filled || undefined}
                  data-error={err?.key === r.key || undefined}
                  style={{ ["--i" as string]: Math.min(i, 8) }}
                >
                  <span className="lab-num" aria-hidden>
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <label className="block text-[16px] font-semibold leading-snug tracking-[-0.01em]">
                      {r.label}
                      {r.required && <span className="lab-req"> required</span>}
                    </label>
                    {r.help && <p className="mt-1 text-[13.5px] leading-relaxed text-mute">{r.help}</p>}
                    <div className="mt-3">{r.node}</div>
                  </div>
                </li>
              ))}
            </ol>

            {/* Honeypot: hidden from people, bots fill it. */}
            <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} name="website" aria-hidden className="absolute left-[-9999px] h-0 w-0 opacity-0" />

            <div className="lab-row-in mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between" style={{ ["--i" as string]: Math.min(rows.length, 9) }}>
              <p className={`text-[14px] ${err ? "text-signal" : "text-mute"}`} role={err ? "alert" : undefined}>
                {err ? err.text : answered === total ? "All set. Check your answers, then submit." : `${total - answered} left to answer.`}
              </p>
              <button type="submit" disabled={pending} className="lab-submit">
                <span>{pending ? "Submitting…" : "Submit registration"}</span>
                {pending ? <span className="spinner" /> : <Arrow />}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function Meter({ answered, total, rows }: { answered: number; total: number; rows: Row[] }) {
  return (
    <div className="lab-meter mt-8" aria-live="polite">
      <div className="flex items-baseline justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-mute">
        <span>Progress</span>
        <span>
          <span className="text-ink tabular-nums">{String(answered).padStart(2, "0")}</span> / {String(total).padStart(2, "0")}
        </span>
      </div>
      <div className="mt-3 flex gap-[3px]">
        {rows.map((r) => (
          <span key={r.key} className="lab-tick" data-on={r.filled || undefined} />
        ))}
      </div>
    </div>
  );
}

function Receipt({ name, email, txid }: { name: string; email: string; txid: string | null }) {
  return (
    <div className="lab-receipt" role="status">
      <svg viewBox="0 0 64 64" className="lab-check" aria-hidden>
        <circle cx="32" cy="32" r="29" />
        <path d="M20 33.5l8 8 16-18" />
      </svg>
      <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.18em] text-signal">Registration received</p>
      <h2 className="display mt-2 text-3xl leading-[1.05] md:text-4xl">You&apos;re on the list.</h2>
      <p className="mt-3 max-w-[46ch] text-[15.5px] leading-relaxed text-ink-2">
        {txid ? "We'll match your bKash transaction ID and confirm your seat. Keep the TrxID until the event." : "Your registration is saved. See you at the event!"}
      </p>
      <p className="mt-3 max-w-[52ch] text-[14px] text-mute">
        Once you&apos;re confirmed, sign in at{" "}
        <a href="/auth/login?next=/dashboard&mode=code" className="font-semibold text-ink underline underline-offset-4 hover:text-signal">
          your dashboard
        </a>{" "}
        with a code sent to this email. Team events are set up there.
      </p>
      <dl className="mt-8 border-t border-line font-mono text-[13px]">
        <div className="flex justify-between gap-4 border-b border-line py-3">
          <dt className="uppercase tracking-[0.12em] text-mute">Name</dt>
          <dd className="truncate text-ink">{name}</dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-line py-3">
          <dt className="uppercase tracking-[0.12em] text-mute">Email</dt>
          <dd className="truncate text-ink">{email}</dd>
        </div>
        {txid && (
          <div className="flex justify-between gap-4 border-b border-line py-3">
            <dt className="uppercase tracking-[0.12em] text-mute">TrxID</dt>
            <dd className="uppercase text-ink">{txid}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 20 20" className="lab-arrow h-4 w-4" aria-hidden>
      <path d="M3 10h13M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Input({ f, value, onChange }: { f: RegField; value: string | string[] | undefined; onChange: (v: string | string[]) => void }) {
  const s = typeof value === "string" ? value : "";
  switch (f.type) {
    case "long":
      return <textarea value={s} onChange={(e) => onChange(e.target.value)} rows={4} maxLength={3000} className="lab-input lab-notes" />;
    case "email":
      return <input type="email" value={s} onChange={(e) => onChange(e.target.value)} className="lab-input" />;
    case "phone":
      return <input type="tel" inputMode="tel" value={s} onChange={(e) => onChange(e.target.value)} maxLength={20} className="lab-input" />;
    case "number":
      return <input type="number" value={s} onChange={(e) => onChange(e.target.value)} className="lab-input" />;
    case "date":
      return <input type="date" value={s} onChange={(e) => onChange(e.target.value)} className="lab-input" />;
    case "dropdown":
    case "choice": {
      const opts = f.options ?? [];
      // Short option lists read better as chips than as a native select.
      if (f.type === "dropdown" && opts.length > 8)
        return (
          <select value={s} onChange={(e) => onChange(e.target.value)} className="lab-input lab-select">
            <option value="">Choose…</option>
            {opts.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        );
      return (
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {opts.map((o) => (
            <button type="button" key={o} role="radio" aria-checked={s === o} onClick={() => onChange(s === o ? "" : o)} className="lab-chip">
              {o}
            </button>
          ))}
        </div>
      );
    }
    case "multi": {
      const arr = Array.isArray(value) ? value : [];
      return (
        <div className="flex flex-wrap gap-2">
          {(f.options ?? []).map((o) => {
            const on = arr.includes(o);
            return (
              <button type="button" key={o} role="checkbox" aria-checked={on} onClick={() => onChange(on ? arr.filter((x) => x !== o) : [...arr, o])} className="lab-chip">
                <span className="lab-box" aria-hidden />
                {o}
              </button>
            );
          })}
        </div>
      );
    }
    default:
      return <input value={s} onChange={(e) => onChange(e.target.value)} maxLength={300} className="lab-input" />;
  }
}
