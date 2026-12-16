"use client";
import { useActionState } from "react";
import { sendContact, type FormState } from "@/app/actions";
import { SubmitButton } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";

export function ContactForm() {
  const [state, action] = useActionState<FormState, FormData>(sendContact, null);
  if (state?.ok) {
    return (
      <div className="border-t border-ink pt-6" role="status">
        <p className="headline text-3xl">Message sent.</p>
        <p className="mt-3 text-ink-2">Thanks. Someone from the club will reply by email.</p>
      </div>
    );
  }
  return (
    <form action={action} className="grid gap-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Your name" error={state?.fieldErrors?.name}>
          <input name="name" autoComplete="name" required className={inputClass} />
        </Field>
        <Field label="Email" error={state?.fieldErrors?.email}>
          <input name="email" type="email" autoComplete="email" required className={inputClass} />
        </Field>
      </div>
      <Field label="Subject (optional)">
        <select name="subject" className={inputClass} defaultValue="">
          <option value="">General question</option>
          <option>School program invitation</option>
          <option>Partnership or sponsorship</option>
          <option>Magazine</option>
          <option>Joining the club</option>
        </select>
      </Field>
      <Field label="Message" error={state?.fieldErrors?.message}>
        <textarea name="message" rows={6} required className={`${inputClass} h-auto py-3`} />
      </Field>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {state?.error && <p className="text-[14px] text-signal" role="alert">{state.error}</p>}
      <div>
        <SubmitButton variant="ink" pendingText="Sending…">Send message</SubmitButton>
      </div>
    </form>
  );
}
