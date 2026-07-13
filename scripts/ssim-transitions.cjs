// Consolidated SSIM gate for the 12 transition port demos.
// Copies Remotion reference (port-refs/trans-*.mp4) into comparisons/<id>/reference.mp4,
// then runs the real MP4-vs-MP4 ffmpeg SSIM gate for every trans-* id.
// Usage: node scripts/ssim-transitions.cjs
const fs = require("fs");
const { execSync } = require("child_process");
const os = require("os");
const path = require("path");

const HYP = "C:/Projects/hypercn";
const REFS = "C:/Projects/remocn-upstream/out/port-refs";
const root = "comparisons";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ssim-trans-"));

const ids = fs
  .readdirSync(root)
  .filter((d) => d.startsWith("trans-") && fs.existsSync(`${root}/${d}/candidate.mp4`))
  .sort();

function frameCount(file) {
  const out = execSync(
    `ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "${file}"`,
    { encoding: "utf8" }
  ).trim();
  return parseInt(out, 10) || 0;
}

let pass = 0, fail = 0;
const rows = [];
for (const id of ids) {
  const dir = `${root}/${id}`;
  const refSrc = `${REFS}/${id}.mp4`;
  const ref = `${dir}/reference.mp4`;
  if (!fs.existsSync(refSrc)) {
    console.log(`${id.padEnd(20)} SKIP (no remotion ref)`);
    rows.push({ id, ssim: "—", status: "no-ref" });
    continue;
  }
  fs.copyFileSync(refSrc, ref);
  const cand = `${dir}/candidate.mp4`;
  try {
    const candN = frameCount(cand);
    const refN = frameCount(ref);
    let cmpRef = ref;
    if (candN && refN && candN !== refN) {
      cmpRef = path.join(tmp, `${id}-refnorm.mp4`);
      execSync(`ffmpeg -y -hide_banner -loglevel error -i "${ref}" -vf fps=30 -frames:v ${candN} "${cmpRef}"`, { encoding: "utf8" });
    }
    const out = execSync(`ffmpeg -hide_banner -loglevel info -i "${cmpRef}" -i "${cand}" -lavfi ssim -f null - 2>&1`, { encoding: "utf8" });
    const line = out.split("\n").filter((l) => l.includes("All:")).pop() || "";
    const val = line.split("All:")[1]?.trim() || "?";
    const ok = parseFloat(val) >= 0.95;
    if (ok) pass++; else fail++;
    console.log(`${id.padEnd(20)} SSIM ${val} ${ok ? "PASS" : "FAIL (<0.95)"}`);
    rows.push({ id, ssim: val, status: ok ? "pass" : "fail" });
  } catch (e) {
    console.log(`${id.padEnd(20)} ERR ${e.message.split("\n")[0]}`);
    rows.push({ id, ssim: "ERR", status: "err" });
    fail++;
  }
}
console.log(`\nTRANSITION SSIM: ${pass} pass / ${fail} fail of ${ids.length}`);
