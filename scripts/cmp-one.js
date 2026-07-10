// Compare one candidate vs an upstream reference mp4: copy ref, run ffmpeg SSIM.
// Usage: node scripts/cmp-one.js <id> <refMp4>
const fs = require("fs");
const { execSync } = require("child_process");
const id = process.argv[2];
const ref = process.argv[3];
const dir = `comparisons/${id}`;
fs.mkdirSync(dir, { recursive: true });
fs.copyFileSync(ref, `${dir}/reference.mp4`);
const out = execSync(
  `ffmpeg -hide_banner -loglevel info -i ${dir}/reference.mp4 -i ${dir}/candidate.mp4 -lavfi ssim -f null - 2>&1`,
  { encoding: "utf8" }
);
const line = out.split("\n").filter((l) => l.includes("All:")).pop() || "";
console.log(`${id} -> SSIM ${line.split("All:")[1]?.trim() || "?"}`);
