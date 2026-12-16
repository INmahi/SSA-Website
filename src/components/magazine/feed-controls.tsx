"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Field } from "@/lib/types";

/** Field chips, sort toggle and search. Updates the URL inside a transition so the feed dims while loading. */
export function FeedControls({ fields }: { fields: Pick<Field, "id" | "name" | "color">[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const field = params.get("field") ?? "";
  const sort = params.get("sort") ?? "latest";
  const debounce = useRef<number | undefined>(undefined);

  const go = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) p.set(k, v);
      else p.delete(k);
    }
    p.delete("page");
    start(() => router.push(`${pathname}?${p.toString()}`, { scroll: false }));
  };

  useEffect(() => {
    document.getElementById("feed")?.toggleAttribute("data-pending", pending);
  }, [pending]);

  return (
    <div className="sticky top-[var(--header-h)] z-30 border-b border-line bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-5 py-3 md:flex-row md:items-center md:px-10">
        <div className="-mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:mx-0 md:flex-1 md:px-0 md:pb-0">
          <Chip active={!field} onClick={() => go({ field: null })}>
            All fields
          </Chip>
          {fields.map((f) => (
            <Chip key={f.id} active={field === f.id} onClick={() => go({ field: field === f.id ? null : f.id })} color={f.color}>
              {f.name}
            </Chip>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex border border-ink" role="group" aria-label="Sort">
            {(["latest", "popular"] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={sort === s}
                onClick={() => go({ sort: s === "latest" ? null : s })}
                className={`px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] ${sort === s ? "bg-ink text-paper" : "hover:bg-paper-2"}`}
              >
                {s}
              </button>
            ))}
          </div>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              go({ q: q.trim() || null });
            }}
            className="relative"
          >
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                window.clearTimeout(debounce.current);
                const v = e.target.value;
                debounce.current = window.setTimeout(() => go({ q: v.trim() || null }), 450);
              }}
              placeholder="Search articles"
              aria-label="Search articles"
              className="h-8 w-40 border border-line bg-card px-2.5 text-[13px] focus:w-56 focus:border-ink focus:outline-none md:w-48"
              style={{ transition: "width .3s" }}
            />
            {pending && <span className="spinner absolute right-2 top-2 text-mute" style={{ width: 14, height: 14 }} aria-label="Loading" />}
          </form>
        </div>
      </div>
    </div>
  );
}

function Chip({ active, onClick, children, color }: { active: boolean; onClick: () => void; children: React.ReactNode; color?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap border px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.06em] transition-colors ${
        active ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"
      }`}
    >
      {color && <span className="h-1.5 w-1.5" style={{ background: color }} aria-hidden />}
      {children}
    </button>
  );
}
