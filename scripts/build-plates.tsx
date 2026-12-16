// Regenerates public/plates/*.svg from the plate components.
// Run: npx tsx scripts/build-plates.tsx
import { writeFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ContourPlate, LatticePlate, OrbitPlate, SpectrumPlate, StarChartPlate, WavePlate } from "../src/components/home/science-plates";

const KINDS = { contour: ContourPlate, stars: StarChartPlate, orbit: OrbitPlate, lattice: LatticePlate, spectrum: SpectrumPlate, wave: WavePlate };
for (const [name, Plate] of Object.entries(KINDS)) {
  const svg = renderToStaticMarkup(createElement(Plate, { stroke: "#000" })).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
  writeFileSync(`public/plates/${name}.svg`, svg);
  console.log(name, svg.length);
}
