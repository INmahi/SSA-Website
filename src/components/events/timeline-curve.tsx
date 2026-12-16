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
    // Sample the curve once in plain JS, so each frame is a cheap lookup.
    // (getPointAtLength on a page-long path costs seconds on phones.)
    const at = sampler(geo.d, len);
    p.style.strokeDasharray = `${len} ${len}`;
    const SCATTER = 70; // how far ahead of the black hole the track frays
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
        h.toggleAttribute("data-live", live);
      }
      if (live) {
        // The track just ahead keeps its course but frays as the hole nears it: small,
        // growing scatter across the line, broken into fragments.
        const reach = Math.min(SCATTER, len - t);
        let d = "";
        const n = 40;
        for (let i = 0; i <= n; i++) {
          const k = i / n;
          const s = t + reach * k;
          const [x, y] = at(s);
          const [x2, y2] = at(s + 1);
          const tl = Math.hypot(x2 - x, y2 - y) || 1;
          const amp = 4.5 * (1 - k) * (1 - k);
          const jitter = amp * Math.sin(s * 1.7) * Math.cos(s * 0.63);
          const px = x - ((y2 - y) / tl) * jitter;
          const py = y + ((x2 - x) / tl) * jitter;
          d += `${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`;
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
          {/* The stretch of track just ahead of the black hole, frayed by it. */}
          <path ref={swirlRef} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeDasharray="3 3" className="text-ink/30" style={{ opacity: 0 }} />
          <path ref={line} d={geo.d} fill="none" stroke="currentColor" strokeWidth={2} className="text-signal" strokeLinecap="round" />
        </svg>
      )}
      {geo && (
        <div ref={hole} aria-hidden className="black-hole">
          <canvas ref={paintBlackHole} className="black-hole-sky" />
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

/**
 * Builds a fast point-at-length lookup for a path made of M, L and C commands.
 * Lengths are rescaled to `total` (the browser's own length of the path) so the
 * black hole stays on the tip of the drawn line.
 */
function sampler(d: string, total: number) {
  const nums = d.match(/[MLC]|-?\d*\.?\d+/g) ?? [];
  const xs: number[] = [];
  const ys: number[] = [];
  const ls: number[] = [];
  let x = 0;
  let y = 0;
  let acc = 0;
  const push = (nx: number, ny: number) => {
    if (xs.length) acc += Math.hypot(nx - xs[xs.length - 1], ny - ys[ys.length - 1]);
    xs.push(nx);
    ys.push(ny);
    ls.push(acc);
  };
  let i = 0;
  const n = () => parseFloat(nums[i++]);
  while (i < nums.length) {
    const c = nums[i++];
    if (c === "M" || c === "L") {
      x = n();
      y = n();
      push(x, y);
    } else if (c === "C") {
      const x1 = n(), y1 = n(), x2 = n(), y2 = n(), x3 = n(), y3 = n();
      const steps = Math.max(8, Math.ceil(Math.hypot(x3 - x, y3 - y) / 6));
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        const u = 1 - t;
        push(
          u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3,
          u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3,
        );
      }
      x = x3;
      y = y3;
    }
  }
  const scale = acc > 0 ? acc / total : 1;
  return (s: number) => {
    const L = Math.min(Math.max(s * scale, 0), acc);
    let lo = 0;
    let hi = ls.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (ls[mid] < L) lo = mid;
      else hi = mid;
    }
    const seg = ls[hi] - ls[lo] || 1;
    const t = (L - ls[lo]) / seg;
    return [xs[lo] + (xs[hi] - xs[lo]) * t, ys[lo] + (ys[hi] - ys[lo]) * t] as const;
  };
}

/**
 * Paints the black hole once: a small patch of night sky whose stars are smeared
 * into arcs around a black disc, the way gravity bends their light.
 */
function paintBlackHole(c: HTMLCanvasElement | null) {
  if (!c || c.dataset.painted) return;
  c.dataset.painted = "1";
  const SIZE = 96;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  c.width = c.height = SIZE * dpr;
  const g = c.getContext("2d");
  if (!g) return;
  g.scale(dpr, dpr);
  const m = SIZE / 2;
  const R = 15; // event horizon radius
  // Seeded random, so every visit paints the same sky.
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // Deep space.
  const sky = g.createRadialGradient(m, m, 0, m, m, m);
  sky.addColorStop(0, "#020204");
  sky.addColorStop(0.55, "#0b0c12");
  sky.addColorStop(1, "#0c0d13");
  g.fillStyle = sky;
  g.fillRect(0, 0, SIZE, SIZE);

  // Stars: far ones are points, near ones are stretched into arcs around the hole.
  for (let i = 0; i < 320; i++) {
    const r = R * 1.08 + Math.pow(rnd(), 0.9) * (m - R);
    const a = rnd() * Math.PI * 2;
    const pull = Math.pow(R / (r - R * 0.95), 2.2);
    const span = Math.min(0.9, pull * 0.1);
    const b = 0.35 + rnd() * 0.65;
    const tint = rnd();
    const col = tint < 0.15 ? "255,214,170" : tint < 0.3 ? "190,210,255" : "255,255,255";
    const streak = span > 0.06;
    g.strokeStyle = `rgba(${col},${(b * (streak ? 0.7 : 0.9)).toFixed(2)})`;
    g.lineWidth = streak ? 0.5 : 0.45 + 0.5 * b;
    g.lineCap = "round";
    g.beginPath();
    g.arc(m, m, r, a, a + (streak ? span : 0.012));
    g.stroke();
  }

  // Faint Einstein ring of bent light.
  g.save();
  g.shadowColor = "rgba(200,210,255,0.6)";
  g.shadowBlur = 4;
  g.strokeStyle = "rgba(190,200,235,0.22)";
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(m, m, R * 1.55, 0, Math.PI * 2);
  g.stroke();
  g.restore();

  // Shadow just outside the horizon, then the horizon itself.
  const dark = g.createRadialGradient(m, m, R * 0.9, m, m, R * 1.45);
  dark.addColorStop(0, "rgba(0,0,0,1)");
  dark.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = dark;
  g.fillRect(0, 0, SIZE, SIZE);
  g.fillStyle = "#000";
  g.beginPath();
  g.arc(m, m, R, 0, Math.PI * 2);
  g.fill();

  // Fade the patch of sky softly into the page.
  g.globalCompositeOperation = "destination-in";
  const edge = g.createRadialGradient(m, m, m * 0.55, m, m, m);
  edge.addColorStop(0, "rgba(0,0,0,1)");
  edge.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = edge;
  g.fillRect(0, 0, SIZE, SIZE);
}
