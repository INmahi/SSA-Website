"use client";

/**
 * Half ferris wheel photo slider for the hero.
 *
 * The wheel's hub sits on the right edge of the hero, so only its left half
 * shows. Photos ride the rim: the one at 9 o'clock is shown large, the next
 * one (coming up from below) and the last one (leaving above) are small.
 * It turns on its own, pauses on hover, and any visible photo can be clicked.
 */
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

export type WheelSlide = { src: string; title: string; href?: string; meta?: string; summary?: string };

const INTERVAL = 4200;

export function HeroWheel({ slides, side = "right" }: { slides: WheelSlide[]; side?: "right" | "bottom" }) {
  const bottom = side === "bottom";
  // Angle (CSS degrees, y down) where the front photo sits: 9 o'clock, or 12 o'clock for the bottom wheel.
  const base = bottom ? 270 : 180;
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const n = slides.length;
  const step = 360 / Math.max(n, 6);
  // `turn` only ever grows or shrinks by whole steps, so the wheel never spins back the long way.
  const [turn, setTurn] = useState(0);
  const [paused, setPaused] = useState(false);
  // On touch screens the first tap on the front photo shows its details; the second opens it.
  const [shown, setShown] = useState<number | null>(null);
  const reduce = useRef(false);
  const active = ((turn % n) + n) % n;

  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  useEffect(() => {
    if (paused || reduce.current || n < 2) return;
    const t = window.setInterval(() => {
      if (!document.hidden) {
        setShown(null);
        setTurn((x) => x + 1);
      }
    }, INTERVAL);
    return () => window.clearInterval(t);
  }, [paused, n]);

  const goTo = useCallback(
    (i: number) => {
      let d = i - active;
      if (d > n / 2) d -= n;
      if (d < -n / 2) d += n;
      setShown(null);
      setTurn((x) => x + d);
    },
    [active, n],
  );

  if (n === 0) return null;
  const ring = -turn * step; // degrees

  return (
    <div
      className={
        bottom
          ? "hero-wheel pointer-events-auto relative left-1/2 -translate-x-1/2 touch-pan-y md:hidden"
          : "hero-wheel pointer-events-auto absolute right-0 top-1/2 hidden -translate-y-1/2 md:block"
      }
      style={
        bottom
          ? {
              ["--R" as string]: "min(60vw, 30svh)",
              width: "calc(var(--R) * 2)",
              // Only the top of the wheel shows: cut just below the photos so no empty spokes
              // sit between the slider and the next section. Photos may still rise above the top.
              height: "calc(var(--R) * 0.5)",
              clipPath: "inset(-100vh -100vw 0 -100vw)",
            }
          : { width: "var(--R)", height: "calc(var(--R) * 2)" }
      }
      onPointerDown={(e) => {
        swipe.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const s0 = swipe.current;
        swipe.current = null;
        if (!s0) return;
        const dx = e.clientX - s0.x;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s0.y)) {
          setPaused(true);
          setShown(null);
          setTurn((x) => x + (dx < 0 ? 1 : -1));
          window.setTimeout(() => setPaused(false), 6000);
        }
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Photos from our events"
    >
      {/* The ring: rim, spokes and photos all rotate together around the hub on the right edge. */}
      <div
        className={bottom ? "absolute left-0 top-0" : "absolute left-0 top-0"}
        style={{
          width: "calc(var(--R) * 2)",
          height: "calc(var(--R) * 2)",
          transform: `rotate(${ring}deg)`,
          transition: "transform 1.1s cubic-bezier(0.65, 0, 0.35, 1)",
        }}
      >
        <div className="absolute inset-0 rounded-full border border-ink/25" />
        <div className="absolute inset-[14%] rounded-full border border-ink/10" />
        {slides.map((_, i) => (
          <div
            key={`spoke-${i}`}
            className="absolute left-1/2 top-1/2 h-px origin-left bg-ink/15"
            style={{ width: "var(--R)", transform: `rotate(${base + i * step}deg)` }}
          />
        ))}
        {slides.map((s, i) => {
          // Where this photo is right now, relative to 9 o'clock (0 = front).
          let off = (((i * step + ring) % 360) + 360) % 360; // relative to the front position
          if (off > 180) off -= 360;
          const k = Math.round(off / step);
          const front = k === 0;
          const near = Math.abs(k) === 1;
          const visible = Math.abs(k) <= 2;
          const scale = front ? 1 : near ? 0.4 : 0.24;
          const a = ((base + i * step) * Math.PI) / 180;
          return (
            <div
              key={s.src + i}
              className="absolute"
              style={{
                left: `calc(50% + ${Math.cos(a).toFixed(4)} * var(--R))`,
                top: `calc(50% + ${Math.sin(a).toFixed(4)} * var(--R))`,
                transform: `translate(-50%, -50%) rotate(${-ring}deg)`,
                transition: "transform 1.1s cubic-bezier(0.65, 0, 0.35, 1)",
                zIndex: front ? 3 : near ? 2 : 1,
              }}
              aria-hidden={!front}
            >
              <div
                style={{
                  width: bottom ? "calc(var(--R) * 0.9)" : "calc(var(--R) * 1.06)",
                  transform: `scale(${scale})`,
                  opacity: visible ? (front ? 1 : near ? 0.9 : 0.45) : 0,
                  transition: "transform 1.1s cubic-bezier(0.65, 0, 0.35, 1), opacity .8s",
                }}
              >
                {front ? (
                  <div
                    tabIndex={0}
                    data-shown={shown === i || undefined}
                    onClick={() => {
                      // Photos don't link anywhere; a tap on touch screens toggles the details.
                      setShown(shown === i ? null : i);
                      setPaused(true);
                    }}
                    className="group relative block aspect-[4/3] overflow-hidden rounded-xl bg-paper-2 shadow-[0_20px_50px_-20px_rgba(18,18,16,.45)]">
                    <Image
                      src={s.src}
                      alt={s.title}
                      fill
                      sizes="40vw"
                      className="object-cover transition duration-500 group-hover:scale-[1.06] group-hover:blur-[6px] group-focus-visible:scale-[1.06] group-focus-visible:blur-[6px] group-data-[shown]:scale-[1.06] group-data-[shown]:blur-[6px]"
                    />
                    <span className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-ink/80 via-ink/45 to-ink/10 p-4 opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100 group-data-[shown]:opacity-100 md:p-5">
                      {s.meta && <span className="text-[12px] text-paper/80">{s.meta}</span>}
                      <span className="headline mt-1 block text-[18px] leading-snug text-paper md:text-[20px]">{s.title}</span>
                      {s.summary && <span className="mt-2 line-clamp-3 block text-[13.5px] leading-relaxed text-paper/85">{s.summary}</span>}
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    tabIndex={visible ? 0 : -1}
                    onClick={() => goTo(i)}
                    className="relative block aspect-[4/3] w-full overflow-hidden rounded-[18px] bg-paper-2 outline-offset-4"
                    aria-label={`Show ${s.title}`}
                  >
                    <Image src={s.src} alt="" fill sizes="15vw" className="object-cover grayscale-[40%]" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
        {/* Hub */}
        <div className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink bg-paper" />
      </div>
    </div>
  );
}
