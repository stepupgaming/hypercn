// EXACT cross-engine comparison: strict RGBA pixel diff between two PNG
// frame sequences rendered by two different engines (Remotion baseline vs
// HyperFrames candidate). Reports the gate metrics the user requires:
//   differentFrames, differentPixels, differentRgbaBytes, maximumChannelDifference
// plus a diagnostic SSIM. SSIM is NOT the gate — raw byte diff is.
const fs = require("fs");
const path = require("path");
const { PNG } = require("C:/Projects/hypercn/node_modules/pngjs");

const refDir = "C:/Projects/remocn-upstream/out/motion-batch-hfflags/frames";
const candDir = "C:/Projects/remocn-upstream/out/motion-batch/cand-frames";

// Both comps are white-backed. HyperFrames PNGs carry an alpha channel; Remotion
// PNGs are RGB. Flatten onto opaque white before diffing so alpha doesn't
// masquerade as a 255-channel difference.
function flattenWhite(png) {
  const { width: W, height: H, data } = png;
  const out = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const o = i * 4;
    const a = data.length > o + 3 ? data[o + 3] / 255 : 1;
    for (let c = 0; c < 3; c++) {
      const fg = data[o + c];
      out[o + c] = Math.round(fg * a + 255 * (1 - a));
    }
    out[o + 3] = 255;
  }
  return out;
}

function loadPng(p) {
  return PNG.sync.read(fs.readFileSync(p));
}
function listSorted(dir) {
  return fs.readdirSync(dir).filter((f) => f.endsWith(".png")).sort();
}

const refFiles = listSorted(refDir);
const candFiles = listSorted(candDir);

let differentFrames = 0;
let totalDiffPixels = 0;
let totalDiffBytes = 0;
let maxChannelDiff = 0;
const ssimSum = [];

const n = Math.min(refFiles.length, candFiles.length);

for (let i = 0; i < n; i++) {
  const ref = loadPng(path.join(refDir, refFiles[i]));
  const cand = loadPng(path.join(candDir, candFiles[i]));
  if (ref.width !== cand.width || ref.height !== cand.height) {
    console.log(`frame ${i}: SIZE MISMATCH ${ref.width}x${ref.height} vs ${cand.width}x${cand.height}`);
    differentFrames++;
    continue;
  }
  const rp = flattenWhite(ref);
  const cp = flattenWhite(cand);
  const W = ref.width, H = ref.height;
  let fp = 0, fb = 0, maxc = 0;
  let ssimNum = 0, ssimDen = 0;
  for (let px = 0; px < rp.length; px += 4) {
    for (let c = 0; c < 4; c++) {
      const d = Math.abs(rp[px + c] - cp[px + c]);
      if (d > 0) {
        fb += 1;
        if (c < 3) fp += 1; // count a pixel once per differing RGB (alpha excluded from pixel count)
        if (d > maxc) maxc = d;
      }
    }
    ssimNum += 0; // placeholder; SSIM computed below
  }
  // proper per-frame SSIM (luma) for diagnostics
  let s = ssimLuma(rp, cp, W, H);
  ssimSum.push(s);
  if (fp > 0 || fb > 0) differentFrames++;
  totalDiffPixels += fp;
  totalDiffBytes += fb;
  if (maxc > maxChannelDiff) maxChannelDiff = maxc;
  if (i < 3 || fp > 0) console.log(`frame ${i}: diffPixels=${fp} diffBytes=${fb} maxCh=${maxc} ssim=${s.toFixed(6)}`);
}

function ssimLuma(a, b, W, H) {
  // downsample-by-avg 4x4 blocks for speed; structural metric only (diagnostic)
  const bw = Math.max(1, Math.floor(W / 4)), bh = Math.max(1, Math.floor(H / 4));
  const ra = new Float64Array(bw * bh), ca = new Float64Array(bw * bh);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    let s1 = 0, s2 = 0, c = 0;
    for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 4; dx++) {
      const yy = Math.min(H - 1, y * 4 + dy), xx = Math.min(W - 1, x * 4 + dx);
      const o = (yy * W + xx) * 4;
      s1 += a[o]; s2 += b[o]; c++;
    }
    ra[y * bw + x] = s1 / c; ca[y * bw + x] = s2 / c;
  }
  const N = bw * bh;
  let m1 = 0, m2 = 0; for (let i = 0; i < N; i++) { m1 += ra[i]; m2 += ca[i]; } m1 /= N; m2 /= N;
  let v1 = 0, v2 = 0, cov = 0;
  for (let i = 0; i < N; i++) { const d1 = ra[i] - m1, d2 = ca[i] - m2; v1 += d1 * d1; v2 += d2 * d2; cov += d1 * d2; }
  v1 /= N; v2 /= N; cov /= N;
  const C1 = 0.01 * 255 * 0.01 * 255, C2 = 0.03 * 255 * 0.03 * 255;
  const num = (2 * m1 * m2 + C1) * (2 * cov + C2);
  const den = (m1 * m1 + m2 * m2 + C1) * (v1 + v2 + C2);
  return den === 0 ? 1 : num / den;
}

const meanSsim = ssimSum.reduce((a, b) => a + b, 0) / (ssimSum.length || 1);
console.log("\n=== EXACT GATE RESULT ===");
console.log("referenceFrames     =", refFiles.length);
console.log("candidateFrames     =", candFiles.length);
console.log("frameCountMatch     =", refFiles.length === candFiles.length);
console.log("differentFrames     =", differentFrames);
console.log("differentPixels      =", totalDiffPixels);
console.log("differentRgbaBytes  =", totalDiffBytes);
console.log("maximumChannelDiff  =", maxChannelDiff);
console.log("meanSsim(diag)      =", meanSsim.toFixed(9));
console.log("STATUS              =", (differentFrames === 0 && totalDiffPixels === 0 && maxChannelDiff === 0) ? "EXACT" : "NOT EXACT");
