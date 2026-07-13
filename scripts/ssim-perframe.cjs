// Per-frame SSIM between two mp4s (resampled to N frames, yuv420p).
// Usage: node scripts/ssim-perframe.cjs <ref.mp4> <cand.mp4> [frames]
const { execSync } = require("child_process");
const fs = require("fs");
const ref = process.argv[2];
const cand = process.argv[3];
const NF = parseInt(process.argv[4] || "60", 10);
const T = "F:/tmp";
const rd = `${T}/pf/r`, cd = `${T}/pf/c`;
fs.rmSync(rd, { recursive: true, force: true });
fs.rmSync(cd, { recursive: true, force: true });
fs.mkdirSync(rd, { recursive: true });
fs.mkdirSync(cd, { recursive: true });
const sh = (c) => {
  try { return execSync(c, { encoding: "utf8" }); }
  catch (e) { return (e.stdout || "") + (e.stderr || ""); }
};
sh(`ffmpeg -y -hide_banner -loglevel error -i "${ref}" -vf fps=30 -frames:v ${NF} -an -pix_fmt yuv420p "${rd}/f%03d.png"`);
sh(`ffmpeg -y -hide_banner -loglevel error -i "${cand}" -vf fps=30 -frames:v ${NF} -an -pix_fmt yuv420p "${cd}/f%03d.png"`);
const out = [];
for (let i = 1; i <= NF; i++) {
  const f = String(i).padStart(3, "0");
  const rp = `${rd}/f${f}.png`, cp = `${cd}/f${f}.png`;
  if (!fs.existsSync(rp) || !fs.existsSync(cp)) { out.push("MISS"); continue; }
  const o = sh(`ffmpeg -hide_banner -i "${rp}" -i "${cp}" -lavfi ssim -f null - 2>&1`);
  const m = o.match(/All:([\d.]+)/);
  out.push(m ? m[1] : "ERR");
}
console.log(out.join(" "));
const nums = out.filter(x => x !== "MISS" && x !== "ERR").map(Number);
if (nums.length) {
  const min = Math.min(...nums), max = Math.max(...nums);
  const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
  console.log(`min=${min.toFixed(4)} max=${max.toFixed(4)} mean=${mean.toFixed(4)}`);
}
