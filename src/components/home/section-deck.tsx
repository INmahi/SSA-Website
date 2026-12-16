"use client";

/** "Explore" button in the hero: smoothly scrolls to the first section below it. */
export function ExploreButton({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        const next = document.querySelectorAll<HTMLElement>("[data-deck]")[1];
        if (!next) return;
        const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 0;
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: next.getBoundingClientRect().top + window.scrollY - header, behavior: reduce ? "auto" : "smooth" });
      }}
    >
      {children}
    </button>
  );
}
