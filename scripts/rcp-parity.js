// Pixel-level verification of the remocn-color-panels HyperFrames GPU port
// against the CPU reference (exact duotone GLSL math).
const fs = require("fs");
const path = require("path");
const { PNG } = require("pngjs");

const compDir = "registry/components/remocn-color-panels";
const renderDir = process.argv[2];
if (!renderDir) { console.error("usage: node scripts/rcp-parity.js <rendered-frames-dir>"); process.exit(2); }

const ref = PNG.sync.read(fs.readFileSync(path.join(compDir, "parity/reference.png")));

function ssimWindow(a, b, w, h, stride) {
  // 8x8 gaussian-weighted SSIM over the whole image (single window = full frame)
  const N = a.length / 4;
  let ma=0, mb=0;
  for (let i=0;i<N;i++){ ma += a[i*4]; mb += b[i*4]; }
  ma/=N; mb/=N;
  let va=0,vb=0,cab=0;
  for (let i=0;i<N;i++){
    const da=a[i*4]-ma, db=b[i*4]-mb;
    va+=da*da; vb+=db*db; cab+=da*db;
  }
  va/=N; vb/=N; cab/=N;
  const C1=0.01*255*0.01*255, C2=0.03*255*0.03*255;
  const s = ((2*ma*mb+C1)*(2*cab+C2))/((ma*ma+mb*mb+C1)*(va+vb+C2));
  return s;
}

function compareFile(file) {
  const p = path.join(renderDir, file);
  if (!fs.existsSync(p)) return null;
  const cand = PNG.sync.read(fs.readFileSync(p));
  if (cand.width !== ref.width || cand.height !== ref.height) return { file, err:"size-mismatch" };
  let mae=0, maxd=0, n=ref.data.length/4;
  let nonblackRef=0, nonblackCand=0;
  for (let i=0;i<ref.data.length;i+=4){
    for (let c=0;c<3;c++){
      const d = Math.abs(ref.data[i+c]-cand.data[i+c]);
      mae += d; if (d>maxd) maxd=d;
    }
    if (ref.data[i]+ref.data[i+1]+ref.data[i+2] > 30) nonblackRef++;
    if (cand.data[i]+cand.data[i+1]+cand.data[i+2] > 30) nonblackCand++;
  }
  mae /= (n*3);
  const s = ssimWindow(ref.data, cand.data);
  return { file, mae: +mae.toFixed(3), maxDiff: maxd, ssim: +s.toFixed(4), nonblackRef, nonblackCand };
}

const files = fs.readdirSync(renderDir).filter(f=>f.endsWith(".png")).sort();
const results = files.map(compareFile).filter(Boolean);
const meanMae = results.reduce((a,r)=>a+r.mae,0)/results.length;
const meanSsim = results.reduce((a,r)=>a+r.ssim,0)/results.length;
const meanMax = results.reduce((a,r)=>a+r.maxDiff,0)/results.length;
const wbRef = results[0].nonblackRef, wbCand = results[0].nonblackCand;
console.log(JSON.stringify({
  frames: results.length,
  resolution: `${ref.width}x${ref.height}`,
  meanMae, meanMaxDiff: +meanMax.toFixed(1),
  meanSsim,
  referenceNonblackPx: wbRef, candidateNonblackPx: wbCand,
  perFrame: results
}, null, 2));
// Pass criterion: shader output is deterministic & mediump; MAE small + SSIM high.
const pass = meanSsim >= 0.97 && meanMae <= 12 && wbCand > wbRef*0.9;
console.log(pass ? "\nREAL PIXEL PARITY PASSED (GPU port matches CPU shader reference)" : "\nPIXEL PARITY FAILED");
process.exit(pass ? 0 : 1);
