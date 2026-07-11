// Compare candidate.mp4 vs reference.mp4 for each id in comparisons/.
// Usage: node scripts/ssim-all.js [id1 id2 ...]
const fs = require("fs");
const { execSync } = require("child_process");
const ids = process.argv.slice(2);
const root = "comparisons";
const targets = ids.length
  ? ids
  : fs.readdirSync(root).filter((d) => fs.existsSync(`${root}/${d}/reference.mp4`) && fs.existsSync(`${root}/${d}/candidate.mp4`));
for (const id of targets) {
  const dir = `${root}/${id}`;
  if (!fs.existsSync(`${dir}/reference.mp4`) || !fs.existsSync(`${dir}/candidate.mp4`)) {
    console.log(`${id.padEnd(16)} SKIP (missing pair)`);
    continue;
  }
  try {
    const out = execSync(
      `ffmpeg -hide_banner -loglevel info -i ${dir}/reference.mp4 -i ${dir}/candidate.mp4 -lavfi ssim -f null - 2>&1`,
      { encoding: "utf8" }
    );
    const line = out.split("\n").filter((l) => l.includes("All:")).pop() || "";
    const val = line.split("All:")[1]?.trim() || "?";
    console.log(`${id.padEnd(16)} SSIM ${val}`);
  } catch (e) {
    console.log(`${id.padEnd(16)} ERR ${e.message.split("\n")[0]}`);
  }
}
