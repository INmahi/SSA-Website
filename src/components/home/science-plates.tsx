/**
 * Line-drawn science plates used as faded section backgrounds and as
 * generated covers. Deterministic (seeded), so server and client agree.
 */

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

type PlateProps = { className?: string; seed?: number; stroke?: string };

/** Topographic contour lines, for earth science. */
export function ContourPlate({ className = "", seed = 7, stroke = "currentColor" }: PlateProps) {
  const r = rng(seed);
  const peaks = Array.from({ length: 3 }, () => ({ x: 200 + r() * 800, y: 150 + r() * 500, s: 0.7 + r() * 0.8 }));
  const paths: string[] = [];
  for (const p of peaks) {
    for (let k = 1; k <= 16; k++) {
      const base = k * 26 * p.s;
      let d = "";
      const n = 72;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2;
        const wob = 1 + 0.12 * Math.sin(a * 3 + k * 0.4 + seed) + 0.07 * Math.sin(a * 5 - k * 0.3);
        const x = p.x + Math.cos(a) * base * wob * 1.35;
        const y = p.y + Math.sin(a) * base * wob;
        d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      paths.push(d + "Z");
    }
  }
  return (
    <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <g fill="none" stroke={stroke} strokeWidth="1">
        {paths.map((d, i) => (
          <path key={i} d={d} opacity={i % 5 === 0 ? 0.9 : 0.45} strokeWidth={i % 5 === 0 ? 1.4 : 0.8} />
        ))}
      </g>
    </svg>
  );
}

/** Star chart with a coordinate grid and a few constellations. */
export function StarChartPlate({ className = "", seed = 11, stroke = "currentColor" }: PlateProps) {
  const r = rng(seed);
  const stars = Array.from({ length: 260 }, () => ({ x: r() * 1200, y: r() * 800, m: r() }));
  const groups = Array.from({ length: 5 }, () => {
    const cx = 100 + r() * 1000;
    const cy = 100 + r() * 600;
    return Array.from({ length: 5 + Math.floor(r() * 3) }, () => ({ x: cx + (r() - 0.5) * 220, y: cy + (r() - 0.5) * 160 }));
  });
  return (
    <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <g fill="none" stroke={stroke} strokeWidth="0.7" opacity="0.5">
        {[200, 360, 520, 680, 840].map((rad) => (
          <circle key={rad} cx="600" cy="1000" r={rad} />
        ))}
        {Array.from({ length: 13 }, (_, i) => {
          const a = Math.PI + (i / 12) * Math.PI;
          return <line key={i} x1="600" y1="1000" x2={600 + Math.cos(a) * 1200} y2={1000 + Math.sin(a) * 1200} />;
        })}
      </g>
      <g fill="none" stroke={stroke} strokeWidth="1">
        {groups.map((g, i) => (
          <polyline key={i} points={g.map((p) => `${p.x.toFixed(0)},${p.y.toFixed(0)}`).join(" ")} />
        ))}
      </g>
      <g fill={stroke}>
        {stars.map((s, i) => (
          <circle key={i} cx={s.x.toFixed(1)} cy={s.y.toFixed(1)} r={(0.6 + s.m * s.m * 2.6).toFixed(2)} />
        ))}
        {groups.flat().map((p, i) => (
          <circle key={`g${i}`} cx={p.x.toFixed(1)} cy={p.y.toFixed(1)} r="3.4" />
        ))}
      </g>
    </svg>
  );
}

/** Orbital diagram: a star, planets and their paths. */
export function OrbitPlate({ className = "", stroke = "currentColor" }: PlateProps) {
  const orbits = [90, 150, 230, 320, 430, 560];
  return (
    <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <g fill="none" stroke={stroke}>
        {orbits.map((o, i) => (
          <ellipse key={o} cx="820" cy="420" rx={o * 1.25} ry={o * 0.55} strokeWidth="1" strokeDasharray={i % 2 ? "2 6" : undefined} transform="rotate(-14 820 420)" />
        ))}
      </g>
      <g fill={stroke}>
        <circle cx="820" cy="420" r="18" />
        {orbits.map((o, i) => {
          const a = (i * 1.7) % (Math.PI * 2);
          const x = 820 + Math.cos(a) * o * 1.25;
          const y = 420 + Math.sin(a) * o * 0.55;
          const rot = (-14 * Math.PI) / 180;
          const rx = 820 + (x - 820) * Math.cos(rot) - (y - 420) * Math.sin(rot);
          const ry = 420 + (x - 820) * Math.sin(rot) + (y - 420) * Math.cos(rot);
          return <circle key={o} cx={rx.toFixed(1)} cy={ry.toFixed(1)} r={4 + (i % 3) * 3} />;
        })}
      </g>
    </svg>
  );
}

/** Crystal lattice: atoms and bonds. */
export function LatticePlate({ className = "", stroke = "currentColor" }: PlateProps) {
  const pts: { x: number; y: number }[] = [];
  const dx = 70;
  const dy = dx * 0.866;
  for (let j = 0; j < 16; j++) for (let i = 0; i < 20; i++) pts.push({ x: i * dx + (j % 2 ? dx / 2 : 0), y: j * dy });
  return (
    <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <g stroke={stroke} strokeWidth="0.9" opacity="0.6">
        {pts.map((p, k) => (
          <g key={k}>
            <line x1={p.x} y1={p.y} x2={p.x + dx} y2={p.y} />
            <line x1={p.x} y1={p.y} x2={p.x + dx / 2} y2={p.y + dy} />
            <line x1={p.x} y1={p.y} x2={p.x - dx / 2} y2={p.y + dy} />
          </g>
        ))}
      </g>
      <g fill={stroke}>
        {pts.map((p, k) => (
          <circle key={k} cx={p.x} cy={p.y} r={k % 7 === 0 ? 9 : 4.5} fill={k % 7 === 0 ? "none" : stroke} stroke={stroke} strokeWidth="1.5" />
        ))}
      </g>
    </svg>
  );
}

/** Absorption spectrum lines. */
export function SpectrumPlate({ className = "", seed = 3, stroke = "currentColor" }: PlateProps) {
  const r = rng(seed);
  const lines = Array.from({ length: 70 }, () => ({ x: r() * 1200, w: 0.5 + r() * r() * 7, o: 0.2 + r() * 0.8 }));
  return (
    <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <g fill={stroke}>
        {lines.map((l, i) => (
          <rect key={i} x={l.x.toFixed(1)} y="0" width={l.w.toFixed(2)} height="800" opacity={l.o.toFixed(2)} />
        ))}
      </g>
      <g stroke={stroke} strokeWidth="1">
        {Array.from({ length: 25 }, (_, i) => (
          <line key={i} x1={i * 50} y1="770" x2={i * 50} y2={i % 5 === 0 ? 740 : 755} />
        ))}
      </g>
    </svg>
  );
}

/** Sine waves, for physics. */
export function WavePlate({ className = "", stroke = "currentColor" }: PlateProps) {
  const waves = Array.from({ length: 14 }, (_, k) => {
    let d = "";
    for (let x = 0; x <= 1200; x += 8) {
      const y = 60 + k * 52 + Math.sin(x * 0.012 + k * 0.5) * (18 + k * 1.5) * Math.sin(x * 0.002 + k * 0.2);
      d += `${x ? "L" : "M"}${x} ${y.toFixed(1)}`;
    }
    return d;
  });
  return (
    <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden>
      <g fill="none" stroke={stroke} strokeWidth="1">
        {waves.map((d, i) => (
          <path key={i} d={d} opacity={i % 4 === 0 ? 0.9 : 0.45} />
        ))}
      </g>
    </svg>
  );
}


export type PlateKind = "contour" | "stars" | "orbit" | "lattice" | "spectrum" | "wave";

/** Picks a plate that suits a science field, for generated article covers. */
export function plateForField(field: string): PlateKind {
  if (["astronomy", "astrophysics"].includes(field)) return "stars";
  if (["space"].includes(field)) return "orbit";
  if (["earth-science", "climate", "water", "ecology", "agriculture"].includes(field)) return "contour";
  if (["chemistry", "materials", "genetics", "biology", "health"].includes(field)) return "lattice";
  if (["physics", "quantum", "energy", "engineering", "robotics"].includes(field)) return "wave";
  return "spectrum";
}

/**
 * A plate drawn by CSS mask from the static /plates/*.svg file, tinted with
 * any colour. Keeps HTML small: no inline SVG.
 */
export function PlateLayer({ kind, className = "", color = "currentColor" }: { kind: PlateKind; className?: string; color?: string }) {
  const url = `url(/plates/${kind}.svg)`;
  return (
    <div
      aria-hidden
      className={className}
      style={{
        backgroundColor: color,
        WebkitMaskImage: url,
        maskImage: url,
        WebkitMaskSize: "cover",
        maskSize: "cover",
        WebkitMaskPosition: "center",
        maskPosition: "center",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
      }}
    />
  );
}
