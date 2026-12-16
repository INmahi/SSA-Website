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
      const phone = window.innerWidth < 768;
      const d = phone ? phonePath(el, nodes, pos, r) : weavePath(nodes.map(pos), r.height);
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

type Pt = readonly [number, number];

/** Wider screens: one smooth curve through every node, weaving down the middle. */
function weavePath(pts: Pt[], height: number) {
  const all: Pt[] = [[pts[0][0], 0], ...pts, [pts[pts.length - 1][0], height]];
  let d = `M${all[0][0].toFixed(1)},${all[0][1].toFixed(1)}`;
  for (let i = 1; i < all.length; i++) {
    const [x0, y0] = all[i - 1];
    const [x1, y1] = all[i];
    const k = (y1 - y0) / 2;
    d += ` C${x0.toFixed(1)},${(y0 + k).toFixed(1)} ${x1.toFixed(1)},${(y1 - k).toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`;
  }
  return d;
}

/**
 * Phones: the cards are wide, so the line must never cross one. From each dot it
 * slopes out into the open side beside that card and runs down it, crosses over
 * only in the gap below the card, then drops into the next dot. Every bend is a
 * smooth rounded corner, so there are no sharp elbows.
 */
function phonePath(el: HTMLElement, nodes: HTMLElement[], pos: (n: HTMLElement) => Pt, r: { width: number; height: number }) {
  const top = (n: HTMLElement) => {
    let y = 0;
    let cur: HTMLElement | null = n;
    while (cur && cur !== el) {
      y += cur.offsetTop;
      cur = cur.offsetParent as HTMLElement | null;
    }
    return y;
  };
  const pts: Pt[] = [];
  const add = (p: Pt) => {
    const last = pts[pts.length - 1];
    if (!last || Math.abs(last[0] - p[0]) > 0.5 || Math.abs(last[1] - p[1]) > 0.5) pts.push(p);
  };
  for (const n of nodes) {
    const p = pos(n);
    const prev = pts[pts.length - 1];
    if (!prev) add([p[0], 0]);
    else add([p[0], prev[1]]); // across the gap, then straight down into this node
    add(p);
    const side = n.dataset.side;
    const li = n.parentElement;
    if (side && li) {
      const bottom = top(li) + li.offsetHeight;
      const free = side === "left" ? (p[0] + r.width) / 2 : p[0] / 2;
      add([free, Math.min(p[1] + 70, bottom - 10)]); // slope out beside the card
      add([free, bottom + 22]); // down to the gap below it
    }
  }
  add([pts[pts.length - 1][0], r.height]);
  return roundedPolyline(pts, 30);
}

function roundedPolyline(pts: Pt[], radius: number) {
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1];
    const [vx, vy] = pts[i];
    const [bx, by] = pts[i + 1];
    const la = Math.hypot(ax - vx, ay - vy);
    const lb = Math.hypot(bx - vx, by - vy);
    const rr = Math.min(radius, la / 2, lb / 2);
    const p1 = [vx + ((ax - vx) / la) * rr, vy + ((ay - vy) / la) * rr];
    const p2 = [vx + ((bx - vx) / lb) * rr, vy + ((by - vy) / lb) * rr];
    d += ` L${p1[0].toFixed(1)},${p1[1].toFixed(1)} Q${vx.toFixed(1)},${vy.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  const end = pts[pts.length - 1];
  return d + ` L${end[0].toFixed(1)},${end[1].toFixed(1)}`;
}
