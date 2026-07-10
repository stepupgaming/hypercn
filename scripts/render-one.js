// Re-render candidate for one id + (optionally) refresh that comparison's candidate.mp4.
const { PNG } = require("C:/Projects/hypercn/node_modules/pngjs");
const fs = require("fs");
const cp = require("child_process");
const HYP = "C:/Projects/hypercn";
const HF = "C:/Projects/hyperframes";
const id = process.argv[2];
if (!id) { console.error("usage: node render-one.js <id>"); process.exit(1); }

function sh(c, wd) { cp.execSync(c, { cwd: wd || HYP, stdio: "inherit" }); }
function flattenWhite(png) {
  const { width: W, height: H, data } = png;
  const o = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const p = i * 4;
    const a = data.length > p + 3 ? data[p + 3] / 255 : 1;
    for (let c = 0; c < 3; c++) o[p + c] = Math.round(data[p + c] * a + 255 * (1 - a));
    o[p + 3] = 255;
  }
  return { width: W, height: H, data: o };
}

const tmp = `renders/tmp-one-${id}-${Date.now()}`;
sh(`hyperframes init "${tmp}"`);
fs.copyFileSync(`registry/components/${id}/src/index.html`, `${tmp}/index.html`);
sh(`hyperframes render "${tmp}" --format png-sequence`);
const rdir = cp.execSync(`ls -d renders/tmp-one-${id}-*`).toString().trim().split("\n").filter(d=>d.includes("_20")).pop();
const frames = fs.readdirSync(rdir).filter(f => f.endsWith(".png")).sort();
const out = `comparisons/${id}/candidate_frames`;
fs.mkdirSync(out, { recursive: true });
frames.forEach((f, i) => {
  const png = PNG.sync.read(fs.readFileSync(`${rdir}/${f}`));
  const w = flattenWhite(png);
  fs.writeFileSync(`${out}/f${String(i + 1).padStart(3, "0")}.png`, PNG.sync.write(w));
});
fs.rmSync(rdir, { recursive: true, force: true });
fs.rmSync(tmp, { recursive: true, force: true });

// rebuild candidate.mp4
const candMp4 = `comparisons/${id}/candidate.mp4`;
sh(`ffmpeg -y -hide_banner -loglevel error -framerate 30 -i "${out}/f%03d.png" -c:v libx264 -pix_fmt yuv420p "${candMp4}"`);
console.log("WROTE", candMp4, "frames:", frames.length);
