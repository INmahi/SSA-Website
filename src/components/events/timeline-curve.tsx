"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Draws the curved line of the events timeline. It finds every [data-node]
 * inside it (year markers and event dots), runs one smooth curve through
 * their centres from top to bottom, and draws it in as the page scrolls.
 */
export function TimelineCurve({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const [geo, setGeo] = useState<{ w: number; h: number; d: string } | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let raf = 0;
    const measure = () => {
      // Offsets, not bounding boxes, so cards mid-way through their slide-in animation don't bend the line.
      const pos = (n: HTMLElement) => {
        let x = n.offsetWidth / 2;
        let y = n.offsetHeight / 2;
        let cur: HTMLElement | null = n;
        while (cur && cur !== el) {
          x += cur.offsetLeft;
          y += cur.offsetTop;
          cur = cur.offsetParent as HTMLElement | null;
        }
        return [x, y] as const;
      };
      const r = { width: el.offsetWidth, height: el.offsetHeight };
      const nodes = [...el.querySelectorAll<HTMLElement>("[data-node]")].filter((n) => n.offsetParent !== null);
      if (nodes.length === 0) return setGeo(null);
      // On phones, between two events the line swings wide into the open space beside the
      // first card, over towards the side the next card sits on, so the cards can stay wide.
      // On wider screens the cards sit side by side, so the line just weaves between them.
      const amp = window.innerWidth < 768 ? r.width * 0.3 : 0;
      const pts: (readonly [number, number])[] = [];
      nodes.forEach((n, i) => {
        const p = pos(n);
        const prev = nodes[i - 1];
        if (amp && prev?.dataset.side && n.dataset.side) {
          const q = pos(prev);
          const dir = n.dataset.side === "left" ? -1 : 1;
          pts.push([r.width / 2 + dir * amp, (q[1] + p[1]) / 2]);
        }
        pts.push(p);
      });
      const first = pts[0];
      const last = pts[pts.length - 1];
      const all = [[first[0], 0] as const, ...pts, [last[0], r.height] as const];
      let d = `M${all[0][0].toFixed(1)},${all[0][1].toFixed(1)}`;
      for (let i = 1; i < all.length; i++) {
        const [x0, y0] = all[i - 1];
        const [x1, y1] = all[i];
        const k = (y1 - y0) / 2;
        d += ` C${x0.toFixed(1)},${(y0 + k).toFixed(1)} ${x1.toFixed(1)},${(y1 - k).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
      }
      setGeo({ w: r.width, h: r.height, d });
    };
    const queue = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    measure();
    const ro = new ResizeObserver(queue);
    ro.observe(el);
    window.addEventListener("load", queue);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("load", queue);
    };
  }, []);

  // Draw the line in as the reader scrolls down.
  useEffect(() => {
    const el = box.current;
    const p = line.current;
    if (!el || !p || !geo) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const len = p.getTotalLength();
    p.style.strokeDasharray = `${len}`;
    let raf = 0;
    const update = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const seen = Math.min(1, Math.max(0, (window.innerHeight * 0.8 - r.top) / r.height));
      p.style.strokeDashoffset = `${len * (1 - seen)}`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [geo]);

  return (
    <div ref={box} className={`relative ${className}`}>
      {geo && (
        <svg aria-hidden className="pointer-events-none absolute left-0 top-0 overflow-visible" width={geo.w} height={geo.h}>
          <path d={geo.d} fill="none" stroke="currentColor" strokeWidth={6} className="text-ink/5" />
          <path ref={line} d={geo.d} fill="none" stroke="currentColor" strokeWidth={2} className="text-signal" strokeLinecap="round" />
        </svg>
      )}
      {children}
    </div>
  );
}
