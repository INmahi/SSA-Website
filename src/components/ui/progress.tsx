"use client";

/**
 * Global navigation feedback.
 * A thin bar starts the moment any internal link is clicked and finishes
 * when the new route renders, so a click never feels ignored.
 * Other code can call startProgress()/doneProgress() for long actions.
 */
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Listener = (on: boolean) => void;
const listeners = new Set<Listener>();
export function startProgress() {
  listeners.forEach((l) => l(true));
}
export function doneProgress() {
  listeners.forEach((l) => l(false));
}

function isInternalNav(e: MouseEvent): boolean {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  const a = (e.target as Element | null)?.closest?.("a");
  if (!a || a.target === "_blank" || a.hasAttribute("download")) return false;
  const href = a.getAttribute("href");
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return false;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return false;
  // Same page, only hash differs: no navigation.
  if (url.pathname === location.pathname && url.search === location.search) return false;
  return true;
}

export function ProgressBar() {
  const pathname = usePathname();
  const search = useSearchParams();
  const [state, setState] = useState<"idle" | "running" | "done">("idle");
  const [width, setWidth] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const onToggle: Listener = (on) => {
      window.clearInterval(timer.current);
      if (on) {
        setState("running");
        setWidth(8);
        timer.current = window.setInterval(() => {
          setWidth((w) => (w < 90 ? w + (90 - w) * 0.08 : w));
        }, 120);
      } else {
        setState((s) => (s === "running" ? "done" : s));
      }
    };
    listeners.add(onToggle);
    const onClick = (e: MouseEvent) => {
      if (isInternalNav(e)) startProgress();
    };
    const onPop = () => startProgress();
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    return () => {
      listeners.delete(onToggle);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
      window.clearInterval(timer.current);
    };
  }, []);

  // Route changed: finish.
  useEffect(() => {
    doneProgress();
  }, [pathname, search]);

  useEffect(() => {
    if (state !== "done") return;
    window.clearInterval(timer.current);
    setWidth(100);
    const t = window.setTimeout(() => {
      setState("idle");
      setWidth(0);
    }, 320);
    return () => window.clearTimeout(t);
  }, [state]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]"
      style={{ opacity: state === "idle" ? 0 : 1, transition: "opacity 300ms" }}
    >
      <div
        className="h-full bg-signal"
        style={{
          width: `${width}%`,
          transition: "width 200ms ease-out",
          boxShadow: "0 0 8px rgba(10,108,201,.6)",
        }}
      />
    </div>
  );
}
