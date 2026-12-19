"use client";
import { useState, useTransition } from "react";
import { saveSiteContent } from "@/app/admin-actions";
import type { SiteSettings } from "@/lib/data";

export function SignupToggle({ initial }: { initial: SiteSettings }) {
  const [open, setOpen] = useState(initial.signupsOpen);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toggle = () => {
    const next = !open;
    // Move the switch at once; the spinner beside it shows the save is running.
    setOpen(next);
    setMsg(null);
    start(async () => {
      const res = await saveSiteContent("settings", { ...initial, signupsOpen: next });
      if (res.ok) setMsg(next ? "Saved. Sign-ups are open." : "Saved. Sign-ups are paused.");
      else {
        setOpen(!next);
        setMsg(res.error ?? "Could not save. Please try again.");
      }
    });
  };
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-line bg-card p-5">
      <div>
        <h2 className="text-lg font-semibold">New account sign-ups</h2>
        <p className="mt-1 text-[14px] text-ink-2">
          {open ? "Open: anyone can create an account." : "Paused: the sign-up page tells visitors to check back later. Existing members can still sign in."}
        </p>
        {msg && <p className="mt-2 text-[13px] text-mute" role="status">{msg}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {pending && (
          <span className="flex items-center gap-2 text-[13px] text-mute" role="status">
            <span className="spinner" style={{ width: 14, height: 14 }} aria-hidden />
            Saving…
          </span>
        )}
        <button
          type="button"
          onClick={toggle}
          disabled={pending}
          role="switch"
          aria-checked={open}
          aria-busy={pending}
          className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:cursor-wait ${open ? "bg-signal" : "bg-line"} ${pending ? "opacity-70" : ""}`}
        >
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-paper shadow transition-all ${open ? "left-6" : "left-1"}`} />
          <span className="sr-only">{open ? "Pause sign-ups" : "Open sign-ups"}</span>
        </button>
      </div>
    </section>
  );
}
