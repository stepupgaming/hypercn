// Copy Remotion references into comparisons/<id>/reference.mp4 for all 18 shaders,
// then run ssim-all.js. Usage: node scripts/ssim-shaders18.cjs
const fs = require("fs");
const cp = require("child_process");
const REF = "C:/Projects/remocn-upstream/out/port-refs";
const OUT = "C:/Projects/hypercn/comparisons";
const shaders = ["shader-color-panels","shader-dithering","shader-dot-orbit","shader-god-rays","shader-grain-gradient","shader-liquid-metal","shader-mesh-gradient","shader-metaballs","shader-neuro-noise","shader-perlin-noise","shader-pulsing-border","shader-simplex-noise","shader-smoke-ring","shader-spiral","shader-swirl","shader-voronoi","shader-warp","shader-water"];
let missing = 0;
for (const s of shaders) {
  const src = `${REF}/${s}.mp4`;
  if (!fs.existsSync(src)) { console.log(`REF MISSING: ${s}`); missing++; continue; }
  fs.mkdirSync(`${OUT}/${s}`, { recursive: true });
  fs.copyFileSync(src, `${OUT}/${s}/reference.mp4`);
}
console.log(`refs staged: ${18 - missing}/18 missing=${missing}`);
console.log(cp.execSync(`node scripts/ssim-all.js ${shaders.join(" ")}`, { encoding: "utf8" }));
