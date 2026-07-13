// Compare candidate.mp4 vs reference.mp4 for each id in comparisons/.
// Frame counts MUST match exactly. Do not resample or truncate: that previously
// hid stale 90-vs-150 and 360-vs-1356 reference/candidate pairs behind plausible
// SSIM values. Duration parity is part of the gate.
// Usage: node scripts/ssim-all.js [id1 id2 ...]
const fs = require("fs");
const { execSync } = require("child_process");


const ids = process.argv.slice(2);
const root = "comparisons";


function frameCount(file) {
  const out = execSync(
    `ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "${file}"`,
    { encoding: "utf8" }
  ).trim();
  return parseInt(out, 10) || 0;
}

const targets = ids.length
  ? ids
  : fs.readdirSync(root).filter((d) => fs.existsSync(`${root}/${d}/reference.mp4`) && fs.existsSync(`${root}/${d}/candidate.mp4`));

let errors = 0;
for (const id of targets) {
  const dir = `${root}/${id}`;
  const ref = `${dir}/reference.mp4`;
  const cand = `${dir}/candidate.mp4`;
  if (!fs.existsSync(ref) || !fs.existsSync(cand)) {
    console.log(`${id.padEnd(16)} SKIP (missing pair)`);
    continue;
  }
  try {
    const candN = frameCount(cand);
    const refN = frameCount(ref);
    if (candN && refN && candN !== refN) {
      console.log(`${id.padEnd(16)} ERR frame-count mismatch ref=${refN} cand=${candN}`);
      errors++;
      continue;
    }
    const out = execSync(
      `ffmpeg -hide_banner -loglevel info -i "${ref}" -i "${cand}" -lavfi ssim -f null - 2>&1`,
      { encoding: "utf8" }
    );
    const line = out.split("\n").filter((l) => l.includes("All:")).pop() || "";
    const val = line.split("All:")[1]?.trim() || "?";
    console.log(`${id.padEnd(16)} SSIM ${val}`);
  } catch (e) {
    console.log(`${id.padEnd(16)} ERR ${e.message.split("\n")[0]}`);
    errors++;
  }
}
if (errors > 0) process.exitCode = 1;
