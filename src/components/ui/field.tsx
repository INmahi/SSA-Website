import type { ReactNode } from "react";

export const inputClass =
  "block h-12 w-full border border-line bg-card px-3.5 text-[15px] text-ink placeholder:text-mute transition-colors focus:border-ink focus:outline-none aria-[invalid=true]:border-signal disabled:opacity-60";

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="eyebrow mb-1.5 block !text-ink">{label}</span>
      {children}
      {hint && !error && <span className="mt-1.5 block text-[13px] text-mute">{hint}</span>}
      {error && (
        <span className="mt-1.5 block text-[13px] text-signal" role="alert">
          {error}
        </span>
      )}
    </label>
  );
}
