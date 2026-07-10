// Measure pixel centroid + bounding box of the dark text region in each frame
// for ref vs cand. If centroids match but glyph pixels differ → pure glyph
// rasterization divergence (unfixable cross-engine). If centroids differ →
// a layout/position port error (fixable).
const fs = require("fs");
const path = require("path");
const { PNG } = require("C:/Projects/hypercn/node_modules/pngjs");
function flattenWhite(png){const{width:W,height:H,data}=png;const o=Buffer.alloc(W*H*4);for(let i=0;i<W*H;i++){const p=i*4;const a=data.length>p+3?data[p+3]/255:1;for(let c=0;c<3;c++)o[p+c]=Math.round(data[p+c]*a+255*(1-a));o[p+3]=255;}return{W,H,data:o};}
function centroid(f){const{W,H,data}=flattenWhite(PNG.sync.read(fs.readFileSync(f)));let sx=0,sy=0,n=0,minX=W,minY=H,maxX=0,maxY=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=(y*W+x)*4;const lum=(data[p]+data[p+1]+data[p+2])/3;if(lum<128){sx+=x;sy+=y;n++;if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;}}return n?{cx:(sx/n).toFixed(1),cy:(sy/n).toFixed(1),n,bbox:[minX,minY,maxX,maxY]}:{n:0};}
const refDir="C:/Projects/remocn-upstream/out/motion-batch-samechrome/frames";
const candDir="C:/Projects/remocn-upstream/out/motion-batch/cand-frames";
for(const fr of ["f001.png","f030.png","f059.png"]){
  console.log(fr, "REF", JSON.stringify(centroid(path.join(refDir,fr))), "CAND", JSON.stringify(centroid(path.join(candDir,fr))));
}
