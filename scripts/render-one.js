// Re-render candidate for one id + (optionally) refresh that comparison's candidate.mp4.
const { PNG } = require("C:/Projects/hypercn/node_modules/pngjs");
const fs = require("fs");
const cp = require("child_process");
const HYP = "C:/Projects/hypercn";
const HF = "C:/Projects/hyperframes";
const id = process.argv[2];
if (!id) { console.error("usage: node render-one.js <id>"); process.exit(1); }

// Background color for alpha-flattening. Read from the registry HTML when the
// body is uniformly transparent, otherwise default to the dark Hypercn base.
function inferBackground(html, fallback) {
  const m = html.match(/html,body\{[^}]*background:([^;}]+)/);
  if (!m) return fallback;
  const raw = m[1].trim();
  if (raw.startsWith("#")) return raw;
  return fallback;
}
const REGISTRY_BG = (() => {
  try {
    const html = fs.readFileSync(`registry/components/${id}/src/index.html`, "utf8");
    return inferBackground(html, "#0a0a0a");
  } catch (_) {
    return "#0a0a0a";
  }
})();
const REGISTRY_RGB = hexToRgb(REGISTRY_BG);

// GPU guard: refuse to render on the AMD iGPU. HyperFrames/Chrome are pinned to
// the RTX 5060 Ti via Windows UserGpuPreferences, but this hard-aborts if a
// render would ever land on the wrong adapter (e.g. a new unpinned chrome version).
function assertDgpu() {
  const fs = require("fs");
  const os = require("os");
  const path = require("path");
  const cp = require("child_process");
  const probe = path.join(os.tmpdir(), "gpu_guard.html");
  fs.writeFileSync(probe,
    '<canvas id=c></canvas><script>var gl=document.getElementById("c").getContext("webgl");' +
    'var e=gl.getExtension("WEBGL_debug_renderer_info");' +
    'document.body.innerText=e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);' +
    '<\/script>');
  const shells = [
    process.env.HF_GUARD_CHROME,
    "C:/Users/Steve/.cache/hyperframes/chrome/chrome-headless-shell/win64-152.0.7928.2/chrome-headless-shell-win64/chrome-headless-shell.exe",
    "C:/Users/Steve/.cache/hyperframes/chrome/chrome-headless-shell/win64-131.0.6778.85/chrome-headless-shell-win64/chrome-headless-shell.exe",
  ].filter(Boolean);
  for (const sh of shells) {
    if (!fs.existsSync(sh)) continue;
    try {
      const out = cp.execFileSync(sh,
        ["--headless", "--no-sandbox", "--use-gl=angle", "--use-angle=gl", "--enable-unsafe-swiftshader",
         "--virtual-time-budget=2000", "--dump-dom", "file://" + probe],
        { timeout: 20000, stdio: ["ignore", "pipe", "ignore"] }).toString();
      const m = out.match(/(NVIDIA|GeForce|Radeon|AMD|Intel|SwiftShader)[^<]*/i);
      const gpu = m ? m[1] : "";
      if (/nvidia|geforce/i.test(gpu)) return;            // dGPU confirmed
      if (/radeon|amd|intel|swiftshader/i.test(gpu)) {     // wrong adapter
        console.error("GPU GUARD: render would use " + gpu + " (iGPU/software), not the RTX 5060 Ti. Aborting. Fix pin or set HF_GUARD_CHROME.");
        process.exit(2);
      }
    } catch (_) { /* try next shell */ }
  }
  console.error("GPU GUARD: could not confirm dGPU; aborting to avoid iGPU usage.");
  process.exit(2);
}
assertDgpu();

function sh(c, wd) { cp.execSync(c, { cwd: wd || HYP, stdio: "inherit" }); }
function hexToRgb(hex) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function flattenOnto(png, rgb) {
  const { width: W, height: H, data } = png;
  const o = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const p = i * 4;
    const a = data[p + 3] / 255;
    o[p]     = Math.round(data[p]     * a + rgb[0] * (1 - a));
    o[p + 1] = Math.round(data[p + 1] * a + rgb[1] * (1 - a));
    o[p + 2] = Math.round(data[p + 2] * a + rgb[2] * (1 - a));
  }
  return { width: W, height: H, data: o };
}

const tmp = `renders/tmp-one-${id}-${Date.now()}`;
sh(`hyperframes init "${tmp}"`);
fs.copyFileSync(`registry/components/${id}/src/index.html`, `${tmp}/index.html`);
sh(`hyperframes render "${tmp}" --format png-sequence --browser-gpu --no-experimental-fast-capture`);
const rdir = cp.execSync(`ls -d renders/tmp-one-${id}-*`).toString().trim().split("\n").filter(d=>d.includes("_20")).pop();
const frames = fs.readdirSync(rdir).filter(f => f.endsWith(".png")).sort();
const out = `comparisons/${id}/candidate_frames`;
fs.rmSync(out, { recursive: true, force: true }); // clear stale frames (e.g. from a prior longer-duration render)
fs.mkdirSync(out, { recursive: true });
frames.forEach((f, i) => {
  const png = PNG.sync.read(fs.readFileSync(`${rdir}/${f}`));
  const w = flattenOnto(png, REGISTRY_RGB);
  fs.writeFileSync(`${out}/f${String(i + 1).padStart(3, "0")}.png`, PNG.sync.write(w));
});
fs.rmSync(rdir, { recursive: true, force: true });
fs.rmSync(tmp, { recursive: true, force: true });

// rebuild candidate.mp4
const candMp4 = `comparisons/${id}/candidate.mp4`;
sh(`ffmpeg -y -hide_banner -loglevel error -framerate 30 -i "${out}/f%03d.png" -c:v libx264 -pix_fmt yuv420p "${candMp4}"`);
console.log("WROTE", candMp4, "frames:", frames.length);
