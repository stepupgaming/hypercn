// Build zoomed ref-vs-cand side-by-side from two existing PNGs (no ffmpeg).
const { PNG } = require("C:/Projects/hypercn/node_modules/pngjs");
const fs = require("fs");
const id = process.argv[2] || "micro-scale-fade";
const refPng = `tmp-ref-${id}.png`;
const candPng = `tmp-cand-${id}.png`;
function fw(png){const{width:W,height:H,data}=png;const o=Buffer.alloc(W*H*4);for(let i=0;i<W*H;i++){const p=i*4;const a=data.length>p+3?data[p+3]/255:1;for(let c=0;c<3;c++)o[p+c]=Math.round(data[p+c]*a+255*(1-a));o[p+3]=255;}return{width:W,height:H,data:o};}
function bbox(img){const{W,H,data}=img;let minX=W,maxX=0,minY=H,maxY=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=(y*W+x)*4;if(data[p]<250||data[p+1]<250||data[p+2]<250){if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;}}return{minX,maxX,minY,maxY};}
const ref = fw(PNG.sync.read(fs.readFileSync(refPng)));
const cand = fw(PNG.sync.read(fs.readFileSync(candPng)));
const b = bbox(ref);
if (b.maxX <= b.minX) { console.error("ref blank"); process.exit(1); }
const pad=15, Z=4;
const x0=Math.max(0,b.minX-pad), x1=Math.min(ref.width,b.maxX+pad);
const y0=Math.max(0,b.minY-pad), y1=Math.min(ref.height,b.maxY+pad);
const cw=x1-x0, ch=y1-y0, W=cw*Z, Hh=ch*Z;
const sheet=Buffer.alloc(W*Hh*4,255);
function blit(src,sx,sy,dx){for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const sp=((sy+y)*src.width+(sx+x))*4;const dp=((y*Z)*W+((dx+x)*Z))*4;for(let zy=0;zy<Z;zy++)for(let zx=0;zx<Z;zx++){const dp2=dp+((zy*W+zx)*4);for(let c=0;c<3;c++)sheet[dp2+c]=src.data[sp+c];sheet[dp2+3]=255;}}}
blit(ref,x0,y0,0); blit(cand,x0,y0,cw);
const out=`tmp-zoom-${id}.png`;
fs.writeFileSync(out, PNG.sync.write({width:W,height:Hh,data:sheet}));
console.log(`wrote ${out} ${W}x${Hh} (ref bbox w=${b.maxX-b.minX} h=${b.maxY-b.minY})`);
