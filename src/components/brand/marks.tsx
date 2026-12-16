/**
 * Placeholder brand marks drawn in code. Swap these for the official
 * SSA atomic logo and SSA Magazine logo files when they arrive.
 */
export function AtomMark({ className = "", title = "SUST Science Arena" }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} role="img" aria-label={title}>
      <g fill="none" stroke="currentColor" strokeWidth="2.2">
        <ellipse cx="24" cy="24" rx="21" ry="8" />
        <ellipse cx="24" cy="24" rx="21" ry="8" transform="rotate(60 24 24)" />
        <ellipse cx="24" cy="24" rx="21" ry="8" transform="rotate(120 24 24)" />
      </g>
      <circle cx="24" cy="24" r="4.2" fill="var(--color-signal)" />
    </svg>
  );
}

export function SiteWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <AtomMark className="h-8 w-8 shrink-0 text-ink" />
      <span className="flex flex-col leading-none">
        <span className="text-[15px] font-bold tracking-[-0.01em]" style={{ fontStretch: "110%" }}>
          SUST Science Arena
        </span>
        {!compact && <span className="eyebrow mt-1 !text-[9.5px]">Shahjalal University · Sylhet</span>}
      </span>
    </span>
  );
}

export function MagazineMark({ className = "", size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  const big = size === "lg";
  return (
    <span className={`inline-flex items-stretch ${className}`} aria-label="SSA Magazine">
      <span
        className={`flex items-center bg-signal font-bold text-white ${big ? "px-3 text-5xl md:text-7xl" : size === "sm" ? "px-1.5 text-sm" : "px-2 text-xl"}`}
        style={{ fontStretch: "118%", letterSpacing: "-0.04em" }}
      >
        SSA
      </span>
      <span
        className={`flex items-center border-y-2 border-r-2 border-ink font-mono uppercase ${big ? "px-3 text-lg md:text-2xl tracking-[0.18em]" : size === "sm" ? "px-1.5 text-[9px] tracking-[0.14em]" : "px-2 text-[11px] tracking-[0.16em]"}`}
      >
        Magazine
      </span>
    </span>
  );
}
