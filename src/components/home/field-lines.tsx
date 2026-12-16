"use client";

/**
 * Hero animation: electric field lines, drawn like a physics textbook plate.
 *
 * A few point charges drift slowly on the right. Thin ink lines trace the
 * field between them, so the drawing keeps re-forming as they move. The
 * cursor carries a small charge that bends the lines; a click or tap flips
 * its sign. Left side fades out so the headline stays clean.
 *
 * Reduced motion: one still frame.
 */
import { useEffect, useRef } from "react";

type Charge = { x: number; y: number; q: number; vx: number; vy: number };

const INK = "18,18,16";
const SIGNAL = "10,108,201";

export function FieldLines({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0;
    let H = 0;
    let raf = 0;
    let running = false;
    let visible = true;
    let charges: Charge[] = [];
    const pointer = { x: 0, y: 0, q: 0, target: 0, sign: 1 };

    const layout = () => {
      const narrow = W < 768;
      const cx = narrow ? W * 0.5 : W * 0.68;
      const s = Math.min(W, H);
      charges = [
        { x: cx - s * 0.22, y: H * 0.38, q: 1, vx: 0.18, vy: 0.11 },
        { x: cx + s * 0.24, y: H * 0.62, q: -1, vx: -0.14, vy: 0.16 },
        { x: cx + s * 0.05, y: H * 0.2, q: -0.7, vx: 0.12, vy: -0.1 },
        { x: cx - s * 0.02, y: H * 0.8, q: 0.8, vx: -0.16, vy: -0.12 },
      ];
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width;
      H = r.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      layout();
    };

    const field = (x: number, y: number, all: Charge[]) => {
      let ex = 0;
      let ey = 0;
      for (const c of all) {
        const dx = x - c.x;
        const dy = y - c.y;
        const r2 = dx * dx + dy * dy + 40;
        const inv = c.q / (r2 * Math.sqrt(r2));
        ex += dx * inv;
        ey += dy * inv;
      }
      return [ex, ey] as const;
    };

    const trace = (all: Charge[], sx: number, sy: number, dir: 1 | -1, sinkR: number) => {
      const step = 4;
      let x = sx;
      let y = sy;
      ctx.moveTo(x, y);
      for (let i = 0; i < 420; i++) {
        let [ex, ey] = field(x, y, all);
        let m = Math.hypot(ex, ey) || 1;
        // midpoint (RK2) for smoother curves
        const mx = x + (dir * step * ex) / m / 2;
        const my = y + (dir * step * ey) / m / 2;
        [ex, ey] = field(mx, my, all);
        m = Math.hypot(ex, ey) || 1;
        x += (dir * step * ex) / m;
        y += (dir * step * ey) / m;
        ctx.lineTo(x, y);
        if (x < -40 || x > W + 40 || y < -40 || y > H + 40) return;
        for (const c of all) {
          if (Math.sign(c.q) === -dir && (x - c.x) ** 2 + (y - c.y) ** 2 < sinkR * sinkR) return;
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      const all = pointer.q > 0.02 ? [...charges, { x: pointer.x, y: pointer.y, q: 0.9 * pointer.q * pointer.sign, vx: 0, vy: 0 }] : charges;
      const seeds = W < 768 ? 18 : 26;
      const r0 = 7;

      ctx.lineWidth = 0.8;
      ctx.lineJoin = "round";
      for (const c of all) {
        if (Math.abs(c.q) < 0.05) continue;
        const dir: 1 | -1 = c.q > 0 ? 1 : -1;
        const n = Math.round(seeds * Math.min(1, Math.abs(c.q)));
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2 + 0.13;
          const hot = k % 9 === 0 && c !== all[all.length - 1];
          ctx.beginPath();
          ctx.strokeStyle = hot ? `rgba(${SIGNAL},0.45)` : `rgba(${INK},0.2)`;
          trace(all, c.x + Math.cos(a) * r0, c.y + Math.sin(a) * r0, dir, 9);
          ctx.stroke();
        }
      }

      // Equipotential rings and charge markers, like a printed figure.
      for (const c of charges) {
        ctx.strokeStyle = `rgba(${INK},0.08)`;
        ctx.lineWidth = 0.8;
        for (const rr of [22, 40]) {
          ctx.beginPath();
          ctx.arc(c.x, c.y, rr, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = c.q > 0 ? `rgba(${SIGNAL},0.7)` : `rgba(${INK},0.55)`;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(c.x - 4, c.y);
        ctx.lineTo(c.x + 4, c.y);
        if (c.q > 0) {
          ctx.moveTo(c.x, c.y - 4);
          ctx.lineTo(c.x, c.y + 4);
        }
        ctx.stroke();
      }
      if (pointer.q > 0.05) {
        ctx.strokeStyle = `rgba(${INK},${0.6 * pointer.q})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 12, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    const tick = () => {
      if (!reduce) {
        const pad = Math.min(W, H) * 0.12;
        const minX = W < 768 ? pad : W * 0.42;
        for (const c of charges) {
          c.x += c.vx;
          c.y += c.vy;
          if (c.x < minX || c.x > W - pad) c.vx *= -1;
          if (c.y < pad || c.y > H - pad) c.vy *= -1;
        }
      }
      pointer.q += (pointer.target - pointer.q) * 0.08;
      draw();
      if (running) raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (running || reduce || !visible || document.hidden) return;
      running = true;
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    resize();
    draw();
    start();

    const ro = new ResizeObserver(() => {
      resize();
      if (!running) draw();
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(canvas);
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);

    const host = canvas.parentElement!;
    const local = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    };
    const onMove = (e: PointerEvent) => {
      local(e);
      if (e.pointerType === "mouse") pointer.target = 1;
    };
    const onLeave = () => (pointer.target = 0);
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element).closest("a,button")) return;
      local(e);
      if (e.pointerType !== "mouse") {
        pointer.target = 1;
        window.setTimeout(() => (pointer.target = 0), 1600);
      } else {
        pointer.sign *= -1;
      }
      if (reduce) draw();
    };
    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerleave", onLeave);
    host.addEventListener("pointerdown", onDown, { passive: true });

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      host.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className={`block h-full w-full ${className}`}
      style={{
        WebkitMaskImage: "linear-gradient(90deg, transparent 0%, rgba(0,0,0,.25) 30%, #000 55%)",
        maskImage: "linear-gradient(90deg, transparent 0%, rgba(0,0,0,.25) 30%, #000 55%)",
      }}
    />
  );
}
