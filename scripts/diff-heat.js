// Diff heatmap: ref vs cand (both 1280x720 frame-37 PNGs already on disk).
const { PNG } = require("C:/Projects/hypercn/node_modules/pngjs");
const fs = require("fs");
const id = process.argv[2] || "micro-scale-fade";
function fw(png){const{width:W,height:H,data}=png;const o=Buffer.alloc(W*H*4);for(let i=0;i<W*H;i++){const p=i*4;const a=data.length>p+3?data[p+3]/255:1;for(let c=0;c<3;c++)o[p+c]=Math.round(data[p+c]*a+255*(1-a));o[p+3]=255;}return{width:W,height:H,data:o};}
const ref = fw(PNG.sync.read(fs.readFileSync(`tmp-ref-${id}.png`)));
const cand = fw(PNG.sync.read(fs.readFileSync(`tmp-cand-${id}.png`)));
const W=ref.width,H=ref.height;
const diff=Buffer.alloc(W*H*4,0);
let maxdiff=0, sum=0, ndiff=0;
for(let i=0;i<W*H;i++){
  const p=i*4;
  // luminance
  const lr=(ref.data[p]+ref.data[p+1]+ref.data[p+2])/3;
  const lc=(cand.data[p]+cand.data[p+1]+cand.data[p+2])/3;
  const d=Math.abs(lr-lc);
  if(d>maxdiff)maxdiff=d;
  if(d>8){ndiff++; sum+=d; const v=Math.min(255,d*2); diff[p]=v; diff[p+1]=0; diff[p+2]=255-v; diff[p+3]=255;}
}
console.log(`${id}: maxLumDiff=${maxdiff} pixelsDiff>8=${ndiff} (${((ndiff/(W*H))*100).toFixed(2)}% of frame)`);
fs.writeFileSync(`tmp-diff-${id}.png`, PNG.sync.write({width:W,height:H,data:diff}));
console.log(`wrote tmp-diff-${id}.png`);
