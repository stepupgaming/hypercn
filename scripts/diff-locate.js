// Diagnostic: locate WHERE the diff is (text region vs whole frame) and the
// magnitude distribution. Reveals whether divergence is pure glyph-AA or a
// layout/position error in the port.
const fs = require("fs");
const path = require("path");
const { PNG } = require("C:/Projects/hypercn/node_modules/pngjs");

function flattenWhite(png) {
  const { width: W, height: H, data } = png;
  const out = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const o = i * 4;
    const a = data.length > o + 3 ? data[o + 3] / 255 : 1;
    for (let c = 0; c < 3; c++) out[o + c] = Math.round(data[o + c] * a + 255 * (1 - a));
    out[o + 3] = 255;
  }
  return out;
}
const refDir = "C:/Projects/remocn-upstream/out/motion-batch-samechrome/frames";
const candDir = "C:/Projects/remocn-upstream/out/motion-batch/cand-frames";
const refFiles = fs.readdirSync(refDir).filter(f=>f.endsWith(".png")).sort();

for (let fi = 0; fi < refFiles.length; fi++) {
  const ref = flattenWhite(PNG.sync.read(fs.readFileSync(path.join(refDir, refFiles[fi]))));
  const cand = flattenWhite(PNG.sync.read(fs.readFileSync(path.join(candDir, refFiles[fi]))));
  const W = 1280, H = 720;
  let minX=W,minY=H,maxX=0,maxY=0;
  const hist = {};
  for (let y=0;y<H;y++) for (let x=0;x<W;x++){
    const o=(y*W+x)*4; let d=0;
    for(let c=0;c<3;c++) d=Math.max(d,Math.abs(ref[o+c]-cand[o+c]));
    if(d>0){ if(x<minX)minX=x; if(x>maxX)maxX=x; if(y<minY)minY=y; if(y>maxY)maxY=y;
      const b=Math.ceil(d/16)*16; hist[b]=(hist[b]||0)+1; }
  }
  if(fi%10===0 || fi===59){
    console.log(`frame ${fi}: bbox x[${minX}-${maxX}] y[${minY}-${maxY}]  hist(rounded diff counts)=`, JSON.stringify(hist));
  }
}
