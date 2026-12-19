"use client";
import { useEffect, useId, useRef, useState, type InputHTMLAttributes } from "react";
import { inputClass } from "@/components/ui/field";

/**
 * Password field with a "torch" show/hide toggle.
 *
 * Show: the eye turns into a torch, a beam of light reaches the password dots
 * and sweeps across them right to left; each dot becomes its real character as
 * the light passes. Hide plays the same thing backwards, then the torch turns
 * back into an eye. With reduced motion the toggle is instant.
 *
 * The real <input> stays type="password" until the sweep has finished, so the
 * characters are only ever drawn by the overlay while the light is on them.
 */

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

const DURATION = 1000; // ms for a full reveal or hide
// Phases on the 0..1 progress line.
const ON = 0.1; // torch switches on (beam fades in at the lens)
const REACH = 0.34; // beam has reached the end of the dots
const SWEPT = 0.88; // beam has swept to the first character; then it fades

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function PasswordInput({ className, ...rest }: Props) {
  const [shown, setShown] = useState(false); // icon state (eye vs torch) and the target
  const [inputType, setInputType] = useState<"password" | "text">("password");
  const [animating, setAnimating] = useState(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const beamRef = useRef<SVGPolygonElement>(null);
  const gradRef = useRef<SVGLinearGradientElement>(null);
  const spotRef = useRef<SVGEllipseElement>(null);

  const uid = useId().replace(/:/g, "");
  const progress = useRef(0); // 0 = hidden, 1 = fully revealed
  const raf = useRef(0);
  const geo = useRef({ apex: 0, start: 0, end: 0, cy: 24, spread: 18 });

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  function measure() {
    const wrap = wrapRef.current!, input = inputRef.current!, btn = btnRef.current!, layer = layerRef.current!;
    const w = wrap.getBoundingClientRect();
    const b = btn.getBoundingClientRect();
    const cs = getComputedStyle(input);
    const value = input.value;

    // Copy the input's text metrics so the overlay lines up with the real text.
    layer.style.fontFamily = cs.fontFamily;
    layer.style.fontSize = cs.fontSize;
    layer.style.fontWeight = cs.fontWeight;
    layer.style.letterSpacing = cs.letterSpacing;
    layer.style.paddingLeft = `${parseFloat(cs.paddingLeft)}px`;
    layer.textContent = value;

    const ctx = document.createElement("canvas").getContext("2d")!;
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const textW = ctx.measureText(value).width;
    const dotsW = ctx.measureText("\u2022".repeat(value.length)).width * 1.15;
    const start = parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth) - 2;
    const lensX = b.left - w.left + (b.width - 20) / 2 + 3; // torch lens inside the 20px icon
    const end = Math.min(start + Math.max(textW, dotsW) + 6, lensX - 6);
    geo.current = { apex: lensX, start, end: Math.max(end, start), cy: w.height / 2, spread: w.height / 2 - 4 };
    svgRef.current!.setAttribute("viewBox", `0 0 ${w.width} ${w.height}`);
  }

  function render(p: number) {
    const { apex, start, end, cy, spread } = geo.current;
    let tip: number, edge: number, opacity: number;
    if (p < ON) {
      tip = apex; edge = end; opacity = p / ON;
    } else if (p < REACH) {
      tip = lerp(apex, end, ease((p - ON) / (REACH - ON))); edge = end; opacity = 1;
    } else if (p < SWEPT) {
      tip = lerp(end, start, ease((p - REACH) / (SWEPT - REACH))); edge = tip; opacity = 1;
    } else {
      tip = start; edge = start; opacity = 1 - (p - SWEPT) / (1 - SWEPT);
    }
    // Spread widens as the beam travels away from the lens.
    const reach = Math.min(1, Math.abs(apex - tip) / 60);
    const s = lerp(3, spread, reach);
    beamRef.current!.setAttribute("points", `${apex},${cy - 2.5} ${apex},${cy + 2.5} ${tip},${cy + s} ${tip},${cy - s}`);
    gradRef.current!.setAttribute("x1", String(apex));
    gradRef.current!.setAttribute("x2", String(tip));
    spotRef.current!.setAttribute("cx", String(tip));
    spotRef.current!.setAttribute("ry", String(s));
    svgRef.current!.style.opacity = String(opacity);
    // Characters are visible to the right of the light's edge.
    layerRef.current!.style.clipPath = `inset(0 0 0 ${edge}px)`;
  }

  function toggle() {
    const target = shown ? 0 : 1;
    setShown(!shown);
    cancelAnimationFrame(raf.current);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      progress.current = target;
      setInputType(target ? "text" : "password");
      setAnimating(false);
      return;
    }

    measure();
    setInputType("password");
    setAnimating(true);
    render(progress.current);

    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / DURATION;
      last = now;
      const p = target ? Math.min(1, progress.current + dt) : Math.max(0, progress.current - dt);
      progress.current = p;
      render(p);
      if (p === target) {
        setAnimating(false);
        setInputType(target ? "text" : "password");
        if (layerRef.current) layerRef.current.textContent = "";
        return;
      }
      raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }

  const torch = shown || animating;

  return (
    <div ref={wrapRef} className="relative">
      <input
        ref={inputRef}
        {...rest}
        type={inputType}
        className={`${className ?? inputClass} pr-12`}
      />

      {/* Revealed characters, drawn only while the light passes. */}
      <div
        ref={layerRef}
        aria-hidden
        className="pointer-events-none absolute inset-y-px left-px right-12 flex items-center overflow-hidden whitespace-pre bg-card text-ink"
        style={{ display: animating ? "flex" : "none" }}
      />

      {/* The beam. */}
      <svg
        ref={svgRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full mix-blend-multiply"
        style={{ display: animating ? "block" : "none", opacity: 0 }}
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient ref={gradRef} id={`${uid}-beam`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="0">
            <stop offset="0" stopColor="#ffc93d" stopOpacity="0.85" />
            <stop offset="1" stopColor="#ffd45c" stopOpacity="0.28" />
          </linearGradient>
          <radialGradient id={`${uid}-spot`}>
            <stop offset="0" stopColor="#ffbf1f" stopOpacity="0.75" />
            <stop offset="1" stopColor="#ffd45c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <polygon ref={beamRef} fill={`url(#${uid}-beam)`} />
        <ellipse ref={spotRef} cy="50%" rx="11" fill={`url(#${uid}-spot)`} />
      </svg>

      <button
        ref={btnRef}
        type="button"
        onClick={toggle}
        onMouseDown={(e) => e.preventDefault()}
        aria-label={shown ? "Hide password" : "Show password"}
        aria-pressed={shown}
        title={shown ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center text-mute transition-colors hover:text-ink focus-visible:text-ink"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          {/* Eye */}
          <g
            className="origin-center transition-[opacity,transform] duration-200 ease-out"
            style={{ opacity: torch ? 0 : 1, transform: torch ? "scale(0.5) rotate(-20deg)" : "none" }}
          >
            <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
          </g>
          {/* Torch, pointing left at the password */}
          <g
            className="origin-center transition-[opacity,transform] duration-200 ease-out"
            style={{ opacity: torch ? 1 : 0, transform: torch ? "none" : "scale(0.5) rotate(20deg)" }}
          >
            <path d="M3 7.5 9.5 9.5v5L3 16.5z" />
            <rect x="9.5" y="9.75" width="9.5" height="4.5" rx="1" />
            <path d="M19 10.75h1.6v2.5H19" />
            <path d="M13 9.75V8.6h2v1.15" />
            <path d="M3 7.5v9" stroke="#e0a400" strokeWidth="2.2" />
          </g>
        </svg>
      </button>
    </div>
  );
}
