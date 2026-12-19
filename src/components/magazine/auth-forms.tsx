"use client";
import Link from "next/link";
import { useActionState, useState, type FormEvent } from "react";
import { signIn, signUp } from "@/app/auth-actions";
import type { FormState } from "@/app/actions";
import { SubmitButton } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { PasswordInput } from "@/components/ui/password-input";
import { BD_DIVISIONS, DIVISION_NAMES } from "@/lib/bd-geo";
import { AFFILIATIONS } from "@/lib/types";

/**
 * React clears a form after each submit. On an error (wrong password, email
 * already used) that looks like the page reloaded, so keep what was typed.
 */
function keepValues(e: FormEvent<HTMLFormElement>) {
  e.preventDefault();
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action] = useActionState<FormState, FormData>(signIn, null);
  return (
    <form action={action} onReset={keepValues} className="grid gap-5">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email">
        <input name="email" type="email" autoComplete="email" required className={inputClass} />
      </Field>
      <Field label="Password">
        <PasswordInput name="password" autoComplete="current-password" required className={inputClass} />
      </Field>
      {state?.error && <p className="border-l-4 border-signal bg-card px-4 py-3 text-[14px] font-medium text-signal" role="alert">{state.error}</p>}
      <SubmitButton variant="ink" pendingText="Signing in…" className="w-full">Sign in</SubmitButton>
      <p className="text-[14px] text-ink-2">
        New here? <Link href={`/auth/signup${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-semibold underline underline-offset-4 hover:text-signal">Create an account</Link>
      </p>
    </form>
  );
}

export function SignupForm({ next }: { next?: string }) {
  const [state, action] = useActionState<(FormState & { confirm?: boolean }) | null, FormData>(signUp, null);
  const [division, setDivision] = useState("");
  const [district, setDistrict] = useState("");
  const fe = state?.fieldErrors ?? {};

  if (state?.confirm) {
    return (
      <div role="status" className="border-t-4 border-ink pt-6">
        <p className="headline text-3xl">Check your inbox.</p>
        <p className="mt-3 text-ink-2">We sent a confirmation link to your email. Open it to finish creating your account, then start writing.</p>
      </div>
    );
  }

  return (
    <form action={action} onReset={keepValues} className="grid gap-5" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Full name" error={fe.full_name}>
        <input name="full_name" autoComplete="name" required className={inputClass} aria-invalid={!!fe.full_name} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Email" error={fe.email}>
          <input name="email" type="email" autoComplete="email" required className={inputClass} aria-invalid={!!fe.email} />
        </Field>
        <Field label="Password" error={fe.password} hint="At least 8 characters.">
          <PasswordInput name="password" autoComplete="new-password" minLength={8} required className={inputClass} aria-invalid={!!fe.password} />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Academic affiliation" error={fe.affiliation}>
          <select name="affiliation" defaultValue="student" className={inputClass}>
            {AFFILIATIONS.map((a) => (
              <option key={a.value} value={a.value}>{a.label}</option>
            ))}
          </select>
        </Field>
        <Field label="Department (optional)">
          <input name="department" placeholder="e.g. Physics" className={inputClass} />
        </Field>
      </div>
      <Field label="Institution" error={fe.institution}>
        <input name="institution" placeholder="e.g. Shahjalal University of Science and Technology" required className={inputClass} aria-invalid={!!fe.institution} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Division" error={fe.division}>
          <select
            name="division"
            value={division}
            onChange={(e) => {
              setDivision(e.target.value);
              setDistrict("");
              // Move straight on to the district.
              requestAnimationFrame(() => document.getElementById("district")?.focus());
            }}
            required
            className={inputClass}
            aria-invalid={!!fe.division}
          >
            <option value="" disabled>Choose division</option>
            {DIVISION_NAMES.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </Field>
        <Field label="District" error={fe.district} hint={division ? `${BD_DIVISIONS[division].length} districts in ${division}` : "Pick a division first"}>
          <select
            id="district"
            name="district"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            disabled={!division}
            required
            className={inputClass}
            aria-invalid={!!fe.district}
          >
            <option value="" disabled>{division ? "Choose district" : "—"}</option>
            {(BD_DIVISIONS[division] ?? []).map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </Field>
      </div>
      <p className="eyebrow">Country: Bangladesh</p>
      {state?.error && <p className="border-l-4 border-signal bg-card px-4 py-3 text-[14px] font-medium text-signal" role="alert">{state.error}</p>}
      <SubmitButton variant="primary" pendingText="Creating account…" className="w-full">Create account</SubmitButton>
      <p className="text-[14px] text-ink-2">
        Already have an account? <Link href="/auth/login" className="font-semibold underline underline-offset-4 hover:text-signal">Sign in</Link>
      </p>
    </form>
  );
}
