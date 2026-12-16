"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { buttonClass } from "@/components/ui/button-class";
import { inputClass } from "@/components/ui/field";

/** Password-free sign in: we email a one-time code (and link). Only for existing accounts. */
export function CodeLogin({ next = "/dashboard", open: startOpen = false }: { next?: string; open?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(startOpen);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className={buttonClass("ghost", "w-full")}>
        Email me a sign-in code instead
      </button>
    );

  const send = () =>
    start(async () => {
      setErr(null);
      const { error } = await createClient().auth.signInWithOtp({
        email: email.trim(),
        options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}` },
      });
      if (error) {
        const m = error.message.toLowerCase();
        setErr(
          m.includes("signups not allowed") || m.includes("not found")
            ? "We couldn't find an account with that email. Use the email you registered with."
            : m.includes("rate") || m.includes("seconds")
              ? "Too many requests. Please wait a minute and try again."
              : error.message,
        );
        return;
      }
      setSent(true);
    });

  const verify = () =>
    start(async () => {
      setErr(null);
      const { error } = await createClient().auth.verifyOtp({ email: email.trim(), token: code.trim(), type: "email" });
      if (error) return setErr("That code didn't work. Check it, or ask for a new one.");
      router.push(safeNext);
      router.refresh();
    });

  return (
    <div className="rounded-md border border-line bg-card p-5">
      <p className="font-semibold">Sign in with an email code</p>
      {!sent ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="mt-3 grid gap-3"
        >
          <p className="text-[13.5px] text-mute">For event participants and anyone who prefers not to use a password. Use the email you registered with.</p>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com" className={inputClass} />
          <button type="submit" disabled={pending} className={buttonClass("ink", "w-full")}>
            {pending && <span className="spinner" />} {pending ? "Sending…" : "Send code"}
          </button>
        </form>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            verify();
          }}
          className="mt-3 grid gap-3"
        >
          <p className="text-[13.5px] text-mute">
            We sent an email to <strong className="text-ink">{email}</strong>. Enter the code from it, or just tap the sign-in link in the email.
          </p>
          <input inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="6-digit code" className={`${inputClass} font-mono text-lg tracking-[0.3em]`} />
          <button type="submit" disabled={pending || code.length < 6} className={buttonClass("ink", "w-full")}>
            {pending && <span className="spinner" />} {pending ? "Checking…" : "Sign in"}
          </button>
          <button type="button" onClick={() => { setSent(false); setCode(""); }} className="text-[13px] text-mute underline underline-offset-4 hover:text-signal">
            Use a different email
          </button>
        </form>
      )}
      {err && <p className="mt-3 text-[14px] text-signal" role="alert">{err}</p>}
    </div>
  );
}
