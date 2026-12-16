"use client";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";

/** One dropdown to filter events by category. Shows a pending state while the list reloads. */
export function CategorySelect({ value, options }: { value: string; options: { value: string; label: string; count: number }[] }) {
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  return (
    <label className="relative inline-flex items-center gap-3">
      <span className="eyebrow !text-ink">Show</span>
      <span className="relative">
        <select
          value={value}
          aria-busy={pending || undefined}
          onChange={(e) => {
            const v = e.target.value;
            start(() => router.push(v ? `${path}?type=${encodeURIComponent(v)}` : path, { scroll: false }));
          }}
          className={`h-11 min-w-56 appearance-none border border-ink bg-paper pl-4 pr-11 text-[15px] outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-signal ${pending ? "opacity-60" : ""}`}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label} ({o.count})
            </option>
          ))}
        </select>
        <span aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[12px]">
          {pending ? <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-ink border-t-transparent align-middle" /> : "▼"}
        </span>
      </span>
    </label>
  );
}
