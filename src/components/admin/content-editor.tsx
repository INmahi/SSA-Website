"use client";
/**
 * Friendly form for editing structured site text. Renders whatever shape the
 * defaults have: text fields, lists of text, and lists of cards, with plain
 * labels so non-technical editors never see JSON.
 */
import { useState, useTransition } from "react";
import { saveSiteContent } from "@/app/admin-actions";
import { buttonClass } from "@/components/ui/button-class";
import { inputClass } from "@/components/ui/field";
import { ImageUpload } from "./image-upload";

const LABELS: Record<string, string> = {
  hero: "Top of the homepage",
  kicker: "Small label above the title",
  titleLines: "Title lines (black)",
  titleAccent: "Last title line (red)",
  intro: "Short description",
  ctaPrimary: "First button text",
  ctaSecondary: "Second button text",
  about: "“What we do” section",
  title: "Title",
  items: "Cards",
  t: "Card title",
  d: "Card text",
  more: "Longer description (shown when the card opens)",
  events: "Events section",
  magazine: "Magazine section",
  steps: "Steps (title and text)",
  join: "“Get involved” section",
  cards: "Cards",
  label: "Small label",
  href: "Link (page or web address)",
  img: "Image",
  contact: "Contact strip (bottom of homepage)",
  teamCta: "Team button text",
  contactCta: "Contact button text",
  icon: "Icon (circle, talk, school, code, telescope, festival or atom)",
  photos: "Hero photo wheel",
  text: "Details shown on hover",
  people: "Team and alumni cards (bottom of homepage)",
  teamTitle: "Team card title",
  teamText: "Team card text",
  alumniTitle: "Alumni card title",
  alumniText: "Alumni card text",
  alumniCta: "Alumni button text",
  committees: "Executive committees (newest first)",
  date: "Date formed",
  members: "Members, one per line as Role: Name (DEPT)",
};

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };

function label(k: string) {
  return LABELS[k] ?? k.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());
}

function blankLike(v: Json): Json {
  if (typeof v === "string") return "";
  if (Array.isArray(v)) return v.map(blankLike);
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blankLike(x)]));
  return v;
}

function TextInput({ value, onChange, name }: { value: string; onChange: (v: string) => void; name: string }) {
  const long = value.length > 70 || ["intro", "d", "more", "text", "members"].includes(name);
  return long ? (
    <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={name === "members" ? 14 : 3} className={`${inputClass} h-auto py-2.5`} />
  ) : (
    <input value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} />
  );
}

function Node({ name, value, onChange, depth, userId }: { name: string; value: Json; onChange: (v: Json) => void; depth: number; userId: string }) {
  if (typeof value === "string" && name === "img") {
    return (
      <div className="max-w-[220px]">
        <span className="mb-1.5 block text-[13px] font-semibold">{label(name)}</span>
        <ImageUpload value={value || null} onChange={(v) => onChange(v ?? "")} userId={userId} aspect="aspect-[4/3]" />
      </div>
    );
  }
  if (typeof value === "string") {
    return (
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-semibold">{label(name)}</span>
        <TextInput name={name} value={value} onChange={onChange} />
      </label>
    );
  }
  if (Array.isArray(value)) {
    const template = value[0] ?? "";
    const set = (i: number, v: Json) => onChange(value.map((x, j) => (j === i ? v : x)));
    const move = (i: number, d: number) => {
      const j = i + d;
      if (j < 0 || j >= value.length) return;
      const next = [...value];
      [next[i], next[j]] = [next[j], next[i]];
      onChange(next);
    };
    return (
      <fieldset className="block">
        <legend className="mb-2 text-[13px] font-semibold">{label(name)}</legend>
        <div className="space-y-3">
          {value.map((item, i) => (
            <div key={i} className={typeof item === "string" ? "flex gap-2" : "border border-line bg-paper p-4"}>
              {typeof item === "string" ? (
                <input value={item} onChange={(e) => set(i, e.target.value)} className={inputClass} />
              ) : (
                <div className="space-y-3">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-mute">#{i + 1}</p>
                  {Array.isArray(item)
                    ? item.map((cell, c) => (
                        <TextInput key={c} name={c === 0 ? "t" : "d"} value={String(cell)} onChange={(v) => set(i, item.map((x, k) => (k === c ? v : x)))} />
                      ))
                    : Object.entries(item as Record<string, Json>).map(([k, v]) => (
                        <Node key={k} name={k} value={v} depth={depth + 1} userId={userId} onChange={(nv) => set(i, { ...(item as Record<string, Json>), [k]: nv })} />
                      ))}
                </div>
              )}
              <div className={`flex gap-1 ${typeof item === "string" ? "" : "mt-3"}`}>
                <button type="button" onClick={() => move(i, -1)} className="h-9 border border-line px-2 text-[12px] hover:border-ink" aria-label="Move up">↑</button>
                <button type="button" onClick={() => move(i, 1)} className="h-9 border border-line px-2 text-[12px] hover:border-ink" aria-label="Move down">↓</button>
                <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} className="h-9 border border-line px-2 text-[12px] text-signal hover:border-signal">
                  Remove
                </button>
              </div>
            </div>
          ))}
          <button type="button" onClick={() => onChange([...value, blankLike(template)])} className="text-[13px] font-semibold underline underline-offset-4 hover:text-signal">
            + Add another
          </button>
        </div>
      </fieldset>
    );
  }
  if (value && typeof value === "object") {
    const inner = Object.entries(value).map(([k, v]) => (
      <Node key={k} name={k} value={v} depth={depth + 1} userId={userId} onChange={(nv) => onChange({ ...value, [k]: nv })} />
    ));
    if (depth === 0) {
      return (
        <section className="border border-ink bg-card">
          <h2 className="border-b border-line px-5 py-3 text-lg font-semibold">{label(name)}</h2>
          <div className="space-y-5 p-5">{inner}</div>
        </section>
      );
    }
    return <div className="space-y-4">{inner}</div>;
  }
  return null;
}

export function ContentEditor({ contentKey, initial, defaults, userId }: { contentKey: string; initial: Json; defaults: Json; userId: string }) {
  const [value, setValue] = useState<Json>(initial);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      const res = await saveSiteContent(contentKey, value);
      setMsg(res.ok ? { ok: true, text: "Saved. The site updates within a minute." } : { ok: false, text: res.error });
      if (res.ok) setDirty(false);
    });

  const obj = value as Record<string, Json>;
  return (
    <div>
      <div className="sticky top-14 z-30 -mx-1 mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper/95 px-1 py-3 backdrop-blur">
        <p className={`text-[14px] ${msg ? (msg.ok ? "text-ok" : "text-signal") : "text-mute"}`} role="status">
          {msg?.text ?? (dirty ? "You have unsaved changes." : "No changes yet.")}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              if (confirm("Reset every field on this page to the original text? You still need to press Save.")) {
                setValue(defaults);
                setDirty(true);
              }
            }}
            className={buttonClass("ghost", "h-10")}
          >
            Reset to original
          </button>
          <button type="button" onClick={save} disabled={pending || !dirty} className={buttonClass("primary", "h-10")}>
            {pending && <span className="spinner" />} {pending ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
      <div className="space-y-6">
        {Object.entries(obj).map(([k, v]) => (
          <Node
            key={k}
            name={k}
            value={v}
            depth={0}
            userId={userId}
            onChange={(nv) => {
              setValue({ ...obj, [k]: nv });
              setDirty(true);
              setMsg(null);
            }}
          />
        ))}
      </div>
    </div>
  );
}
