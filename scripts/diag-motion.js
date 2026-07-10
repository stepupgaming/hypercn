// DIAGNOSTIC: compare per-frame MOTION (text centroid Y + text pixel count)
// between the Remotion reference and the HyperFrames candidate for one id.
// Reveals whether the candidate animation matches the ref curve.
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const { PNG } = require("C:/Projects/hypercn/node_modules/pngjs");

const HYP = "C:/Projects/hypercn";
const UP = "C:/Projects/remocn-upstream";
const id = process.argv[2];
if (!id) { console.log("usage: node diag-motion.js <id>"); process.exit(1); }

function listPng(d) { return fs.readdirSync(d).filter(f => f.endsWith(".png")).sort(); }
function flattenWhite(png) {
  const { width: W, height: H, data } = png;
  const o = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) { const p = i * 4; const a = data.length > p + 3 ? data[p + 3] / 255 : 1;
    for (let c = 0; c < 3; c++) o[p + c] = Math.round(data[p + c] * a + 255 * (1 - a)); o[p + 3] = 255; }
  return { width: W, height: H, data: o };
}
// text metrics: non-white pixels -> count, centroidY, bbox
function metrics(png) {
  const { width: W, height: H, data } = flattenWhite(png);
  let n = 0, sy = 0, minY = H, maxY = 0, minX = W, maxX = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = (y * W + x) * 4;
    if (data[p] < 250 || data[p + 1] < 250 || data[p + 2] < 250) {
      n++; sy += y; if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
    }
  }
  return { n, cy: n ? sy / n : 0, minY, maxY, minX, maxX, w: maxX - minX, h: maxY - minY };
}

// --- reference frames from upstream mp4 ---
const refMp4 = path.join(UP, `out/motion-batch-hfflags/${id}.mp4`);
const refDir = path.join(HYP, "tmp-diag-ref");
fs.rmSync(refDir, { recursive: true, force: true }); fs.mkdirSync(refDir, { recursive: true });
execSync(`ffmpeg -hide_banner -loglevel error -i "${refMp4}" -vsync 0 "${refDir}/f%03d.png"`, { cwd: UP });

// --- candidate frames: render via HF ---
const tmp = path.join(HYP, "tmp-diag-" + id);
fs.rmSync(tmp, { recursive: true, force: true });
execSync(`hyperframes init "${tmp}"`, { cwd: HYP, stdio: "ignore" });
fs.copyFileSync(path.join(HYP, "registry/components", id, "src/index.html"), path.join(tmp, "index.html"));
const out = execSync(`hyperframes render "${tmp}" --format=png-sequence --fps=30 2>&1`, { cwd: HYP, encoding: "utf8" });
const m = out.match(/renders[\\/][^ \r\n]+/);
const candDir = m ? path.join(HYP, m[0]) : null;

const refFrames = listPng(refDir);
const candFrames = candDir ? listPng(candDir) : [];
const n = Math.min(refFrames.length, candFrames.length);

console.log(`\n=== ${id}  (ref=${refFrames.length}, cand=${candFrames.length}, compared=${n}) ===`);
console.log("frame | ref.cy  cand.cy | ref.n   cand.n  | ref.w  cand.w");
for (let i = 1; i <= n; i++) {
  const rf = PNG.sync.read(fs.readFileSync(path.join(refDir, `f${String(i).padStart(3, "0")}.png`)));
  const cf = PNG.sync.read(fs.readFileSync(path.join(candDir, candFrames[i - 1])));
  const r = metrics(rf), c = metrics(cf);
  console.log(
    String(i).padStart(5), "|",
    r.cy.toFixed(1).padStart(6), c.cy.toFixed(1).padStart(7), "|",
    String(r.n).padStart(6), String(c.n).padStart(7), "|",
    String(r.w).padStart(5), String(c.w).padStart(6)
  );
}
fs.rmSync(refDir, { recursive: true, force: true });
fs.rmSync(tmp, { recursive: true, force: true });
if (candDir) fs.rmSync(candDir, { recursive: true, force: true });
