"use client";
import { useState, useTransition } from "react";
import { saveSiteContent } from "@/app/admin-actions";
import type { SiteSettings } from "@/lib/data";

export function SignupToggle({ initial }: { initial: SiteSettings }) {
  const [open, setOpen] = useState(initial.signupsOpen);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toggle = () =>
    start(async () => {
      const next = !open;
      const res = await saveSiteContent("settings", { ...initial, signupsOpen: next });
      if (res.ok) {
        setOpen(next);
        setMsg(next ? "Sign-ups are open." : "Sign-ups are paused.");
      } else setMsg(res.error);
    });
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-line bg-card p-5">
      <div>
        <h2 className="text-lg font-semibold">New account sign-ups</h2>
        <p className="mt-1 text-[14px] text-ink-2">
          {open ? "Open: anyone can create an account." : "Paused: the sign-up page tells visitors to check back later. Existing members can still sign in."}
        </p>
        {msg && <p className="mt-2 text-[13px] text-mute" role="status">{msg}</p>}
      </div>
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        role="switch"
        aria-checked={open}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${open ? "bg-signal" : "bg-line"}`}
      >
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-paper shadow transition-all ${open ? "left-6" : "left-1"}`} />
        <span className="sr-only">{open ? "Pause sign-ups" : "Open sign-ups"}</span>
      </button>
    </section>
  );
}
