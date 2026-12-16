"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteEvent, saveEvent, type EventInput } from "@/app/admin-actions";
import { buttonClass } from "@/components/ui/button-class";
import { Field, inputClass } from "@/components/ui/field";
import { EVENT_CATEGORIES } from "@/lib/types";
import { ImageUpload } from "./image-upload";

// datetime-local works in local time; Dhaka is UTC+6 with no DST.
const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() + 6 * 3600e3).toISOString().slice(0, 16) : "");
const fromLocal = (v: string) => (v ? `${v}:00+06:00` : null);

export function EventForm({ userId, initial }: { userId: string; initial?: EventInput }) {
  const router = useRouter();
  const [e, setE] = useState<EventInput>(
    initial ?? { title: "", summary: "", body: "", category: "talk", starts_at: null, ends_at: null, location: "", cover_url: null, gallery: [], source_url: "", published: true },
  );
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const [deleting, startDelete] = useTransition();
  const set = <K extends keyof EventInput>(k: K, v: EventInput[K]) => {
    setE((x) => ({ ...x, [k]: v }));
    setSaved(false);
  };

  const submit = () =>
    start(async () => {
      setErr(null);
      const res = await saveEvent(e);
      if (!res.ok) return setErr(res.error);
      setSaved(true);
      if (!e.id && res.id) router.replace(`/admin/events/${res.id}?created=1`);
      else router.refresh();
    });

  return (
    <form
      onSubmit={(ev) => {
        ev.preventDefault();
        submit();
      }}
      className="grid gap-8 lg:grid-cols-[1fr_320px]"
    >
      <div className="space-y-5">
        <Field label="Title">
          <input value={e.title} onChange={(x) => set("title", x.target.value)} required className={inputClass} />
        </Field>
        <Field label="One-line summary" hint="Shown on event lists.">
          <input value={e.summary} onChange={(x) => set("summary", x.target.value)} className={inputClass} />
        </Field>
        <Field label="Full description" hint="Leave a blank line between paragraphs.">
          <textarea value={e.body} onChange={(x) => set("body", x.target.value)} rows={8} className={`${inputClass} h-auto py-3`} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Starts">
            <input type="datetime-local" value={toLocal(e.starts_at)} onChange={(x) => set("starts_at", fromLocal(x.target.value))} className={inputClass} />
          </Field>
          <Field label="Ends (optional)">
            <input type="datetime-local" value={toLocal(e.ends_at)} onChange={(x) => set("ends_at", fromLocal(x.target.value))} className={inputClass} />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Category">
            <select value={e.category} onChange={(x) => set("category", x.target.value)} className={inputClass}>
              {Object.entries(EVENT_CATEGORIES).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </Field>
          <Field label="Venue">
            <input value={e.location} onChange={(x) => set("location", x.target.value)} placeholder="e.g. Central Auditorium, SUST" className={inputClass} />
          </Field>
        </div>
        <Field label="Facebook or registration link (optional)">
          <input value={e.source_url} onChange={(x) => set("source_url", x.target.value)} placeholder="https://" className={inputClass} />
        </Field>
      </div>
      <aside className="space-y-5">
        <div>
          <span className="eyebrow mb-1.5 block !text-ink">Cover image</span>
          <ImageUpload value={e.cover_url} onChange={(v) => set("cover_url", v)} userId={userId} label="Upload cover" />
        </div>
        <div>
          <span className="eyebrow mb-1.5 block !text-ink">More photos</span>
          <div className="grid grid-cols-2 gap-2">
            {e.gallery.map((g, i) => (
              <ImageUpload key={g + i} value={g} aspect="aspect-square" userId={userId} onChange={(v) => set("gallery", v ? e.gallery.map((x, j) => (j === i ? v : x)) : e.gallery.filter((_, j) => j !== i))} />
            ))}
            <ImageUpload value={null} aspect="aspect-square" label="Add photo" userId={userId} onChange={(v) => v && set("gallery", [...e.gallery, v])} />
          </div>
        </div>
        <label className="flex items-center gap-2 text-[14px]">
          <input type="checkbox" checked={e.published} onChange={(x) => set("published", x.target.checked)} className="h-4 w-4 accent-[var(--color-signal)]" />
          Show on the public site
        </label>
        {err && <p className="text-[14px] text-signal" role="alert">{err}</p>}
        {saved && <p className="text-[14px] text-ok" role="status">Saved.</p>}
        <button type="submit" disabled={pending} className={buttonClass("primary", "w-full")}>
          {pending && <span className="spinner" />} {pending ? "Saving…" : e.id ? "Save changes" : "Create event"}
        </button>
        {e.id && (
          <button
            type="button"
            disabled={deleting}
            onClick={() => {
              if (!confirm("Delete this event for good? To just hide it, untick “Show on the public site” instead.")) return;
              startDelete(async () => {
                const res = await deleteEvent(e.id!);
                if (res.ok) router.push("/admin/events");
                else setErr(res.error);
              });
            }}
            className={buttonClass("danger", "w-full")}
          >
            {deleting && <span className="spinner" />} Delete event
          </button>
        )}
      </aside>
    </form>
  );
}
