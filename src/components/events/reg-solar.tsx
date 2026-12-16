/** Fixed solar system behind the registration page: orbits stay put, planets go round. */
const PLANETS = [
  { r: 120, size: 7, dur: 26, start: 40 },
  { r: 190, size: 10, dur: 44, start: 200 },
  { r: 270, size: 13, dur: 70, start: 110 },
  { r: 360, size: 9, dur: 105, start: 300 },
  { r: 455, size: 16, dur: 150, start: 20 },
];

export function RegSolar() {
  return (
    <svg className="reg-solar" viewBox="0 0 1000 1000" aria-hidden>
      <circle cx="500" cy="500" r="34" className="sun" />
      <circle cx="500" cy="500" r="58" className="halo" />
      {PLANETS.map((p, i) => (
        <g key={i}>
          <circle cx="500" cy="500" r={p.r} className={i % 2 ? "ring dashed" : "ring"} />
          <g className="orb" style={{ animationDuration: `${p.dur}s`, rotate: `${p.start}deg` }}>
            <circle cx={500 + p.r} cy="500" r={p.size} className="planet" />
          </g>
        </g>
      ))}
    </svg>
  );
}
