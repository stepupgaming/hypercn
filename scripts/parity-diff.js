// Real cross-engine parity diff: Remotion reference vs HyperFrames candidate.
// Loads two PNG sequences, promotes RGB->RGBA where needed, runs the
// @hfm/parity-core SSIM comparator, and prints the distribution + pass/fail.
//
// Usage: node scripts/parity-diff.js <refDir> <candDir> [threshold]
const fs = require("fs");
const path = require("path");
const { PNG } = require("pngjs");
const { compareSequenceSsim } = require("../packages/parity-core/dist/index.js");

function listPngs(dir) {
  return fs
    .readdirSync(dir)
    .filter((f) => f.toLowerCase().endsWith(".png"))
    .sort()
    .map((f) => path.join(dir, f));
}

function loadRGBA(file, bg) {
  const png = PNG.sync.read(fs.readFileSync(file));
  const data = Buffer.from(png.data);
  // Flatten any transparency onto the declared background so an RGBA candidate
  // with a transparent canvas is compared apples-to-apples against an opaque
  // reference that has the same background baked in.
  if (bg) {
    for (let o = 0; o < data.length; o += 4) {
      const a = data[o + 3] / 255;
      data[o] = Math.round(data[o] * a + bg[0] * (1 - a));
      data[o + 1] = Math.round(data[o + 1] * a + bg[1] * (1 - a));
      data[o + 2] = Math.round(data[o + 2] * a + bg[2] * (1 - a));
      data[o + 3] = 255;
    }
  }
  return { width: png.width, height: png.height, data };
}

function main() {
  const [refDir, candDir, thrArg, bgArg] = process.argv.slice(2);
  const threshold = thrArg ? parseFloat(thrArg) : 0.95;
  // Background to flatten transparent candidate frames onto (default #0a0a0a).
  const bgHex = bgArg || "0a0a0a";
  const bg = [
    parseInt(bgHex.slice(0, 2), 16),
    parseInt(bgHex.slice(2, 4), 16),
    parseInt(bgHex.slice(4, 6), 16),
  ];
  if (!refDir || !candDir) {
    console.error("usage: node scripts/parity-diff.js <refDir> <candDir> [threshold] [bgHex]");
    process.exit(2);
  }
  const refFiles = listPngs(refDir);
  const candFiles = listPngs(candDir);
  if (refFiles.length !== candFiles.length) {
    console.error(`frame count mismatch: ref=${refFiles.length} cand=${candFiles.length}`);
    process.exit(3);
  }
  const ref = refFiles.map((f) => loadRGBA(f, bg));
  const cand = candFiles.map((f) => loadRGBA(f, bg));
  const r = compareSequenceSsim(ref, cand, threshold);
  console.log(JSON.stringify(
    {
      frames: r.frames,
      threshold: r.threshold,
      meanSsim: +r.meanSsim.toFixed(4),
      minSsim: +r.minSsim.toFixed(4),
      p05Ssim: +r.p05Ssim.toFixed(4),
      p95Ssim: +r.p95Ssim.toFixed(4),
      passed: r.passed,
      worstFrames: r.perFrame
        .map((s, i) => ({ frame: i, ssim: +s.toFixed(4) }))
        .sort((a, b) => a.ssim - b.ssim)
        .slice(0, 5),
    },
    null,
    2,
  ));
  process.exit(r.passed ? 0 : 1);
}

main();
