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
  const hole = useRef<HTMLDivElement>(null);
  const trackRef = useRef<SVGPathElement>(null);
  const swirlRef = useRef<SVGPathElement>(null);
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

  // Draw the line in as the reader scrolls down. The drawn length glides towards the
  // scroll position instead of jumping with it, so the motion stays smooth.
  useEffect(() => {
    const el = box.current;
    const p = line.current;
    const track = trackRef.current;
    const swirl = swirlRef.current;
    if (!el || !p || !track || !swirl || !geo) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const len = p.getTotalLength();
    // Sample the curve once, so each frame is a cheap lookup.
    const STEP = 2;
    const xs: number[] = [];
    const ys: number[] = [];
    for (let s = 0; s <= len; s += STEP) {
      const q = p.getPointAtLength(s);
      xs.push(q.x);
      ys.push(q.y);
    }
    const at = (s: number) => {
      const f = Math.min(Math.max(s, 0), len) / STEP;
      const i = Math.min(Math.floor(f), xs.length - 2);
      const t = f - i;
      return [xs[i] + (xs[i + 1] - xs[i]) * t, ys[i] + (ys[i + 1] - ys[i]) * t] as const;
    };
    p.style.strokeDasharray = `${len} ${len}`;
    const REACH = 120; // how far ahead the black hole bends the track
    let cur = -1;
    let raf = 0;
    const target = () => {
      const r = el.getBoundingClientRect();
      return Math.min(1, Math.max(0, (window.innerHeight * 0.8 - r.top) / r.height));
    };
    const frame = () => {
      const goal = target();
      cur = cur < 0 ? goal : cur + (goal - cur) * 0.12;
      if (Math.abs(goal - cur) < 0.0004) cur = goal;
      const t = len * cur;
      p.style.strokeDashoffset = `${len - t}`;
      const live = cur > 0.002 && cur < 0.998;
      const [hx, hy] = at(t);
      const h = hole.current;
      if (h) {
        h.style.transform = `translate(${hx.toFixed(1)}px, ${hy.toFixed(1)}px)`;
        h.style.opacity = live ? "1" : "0";
      }
      if (live) {
        // The track just ahead is pulled in: it is drawn as a thin band (two strands, like
        // the track's edges) that wraps round the hole and sinks into it.
        const reach = Math.min(REACH, len - t);
        let d = "";
        const n = 56;
        for (const off of [-2.6, 2.6]) {
          for (let i = 0; i <= n; i++) {
            const k = Math.pow(i / n, 1.5); // more samples close to the hole
            const s = t + reach * k;
            const [x, y] = at(s);
            const [x2, y2] = at(s + 1);
            const tl = Math.hypot(x2 - x, y2 - y) || 1;
            // Offset across the track to get this strand's edge.
            const ex = x - ((y2 - y) / tl) * off;
            const ey = y + ((x2 - x) / tl) * off;
            const f = (1 - k) * (1 - k); // pull is strongest right at the hole
            const ang = 4.2 * f;
            const shrink = 1 - 0.9 * f;
            const vx = (ex - hx) * shrink;
            const vy = (ey - hy) * shrink;
            const px = hx + vx * Math.cos(ang) - vy * Math.sin(ang);
            const py = hy + vx * Math.sin(ang) + vy * Math.cos(ang);
            d += `${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`;
          }
        }
        swirl.setAttribute("d", d);
        swirl.style.opacity = "1";
        track.style.strokeDasharray = `${t.toFixed(1)} ${reach.toFixed(1)} ${len}`;
      } else {
        swirl.style.opacity = "0";
        track.style.strokeDasharray = "none";
      }
      raf = cur === goal ? 0 : requestAnimationFrame(frame);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    frame();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
      cancelAnimationFrame(raf);
    };
  }, [geo]);

  return (
    <div ref={box} className={`relative ${className}`}>
      {geo && (
        <svg aria-hidden className="pointer-events-none absolute left-0 top-0 overflow-visible" width={geo.w} height={geo.h}>
          <path ref={trackRef} d={geo.d} fill="none" stroke="currentColor" strokeWidth={6} className="text-ink/5" />
          {/* The stretch of track being bent into the black hole. */}
          <path ref={swirlRef} fill="none" stroke="currentColor" strokeWidth={1.2} strokeLinecap="round" className="text-ink/35" style={{ opacity: 0 }} />
          <path ref={line} d={geo.d} fill="none" stroke="currentColor" strokeWidth={2} className="text-signal" strokeLinecap="round" />
        </svg>
      )}
      {geo && (
        <div ref={hole} aria-hidden className="black-hole">
          <span className="black-hole-disk" />
          <span className="black-hole-core" />
        </div>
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
      add([free, Math.min(p[1] + 120, bottom - 10)]); // slope out beside the card
      add([free, bottom + 22]); // down to the gap below it
    }
  }
  add([pts[pts.length - 1][0], r.height]);
  return roundedPolyline(pts, 140);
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
    // A cubic with handles pulled most of the way to the corner gives a soft, even bend.
    const c1 = [p1[0] + (vx - p1[0]) * 0.75, p1[1] + (vy - p1[1]) * 0.75];
    const c2 = [p2[0] + (vx - p2[0]) * 0.75, p2[1] + (vy - p2[1]) * 0.75];
    d += ` L${p1[0].toFixed(1)},${p1[1].toFixed(1)} C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  const end = pts[pts.length - 1];
  return d + ` L${end[0].toFixed(1)},${end[1].toFixed(1)}`;
}
