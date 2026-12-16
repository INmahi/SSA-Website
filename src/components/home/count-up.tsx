"use client";
import { useEffect, useRef, useState } from "react";

/** Counts a number up from zero the first time it scrolls into view. Keeps any prefix/suffix, e.g. "15K+". */
export function CountUp({ value, duration = 1600 }: { value: string; duration?: number }) {
  const m = value.match(/^(\D*)([\d,.]+)(.*)$/);
  const target = m ? Number(m[2].replace(/,/g, "")) : NaN;
  const [shown, setShown] = useState(Number.isFinite(target) ? 0 : target);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!Number.isFinite(target)) return;
    const el = ref.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(target);
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - t0) / duration);
          const eased = 1 - Math.pow(1 - p, 4); // fast first, slow at the end
          setShown(Math.round(target * eased));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [target, duration]);

  if (!m || !Number.isFinite(target)) return <span>{value}</span>;
  return (
    <span ref={ref} aria-label={value} className="tabular-nums">
      {m[1]}
      {shown}
      {m[3]}
    </span>
  );
}
