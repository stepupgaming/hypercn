// Robust zoomed ref-vs-candidate text comparison for visual inspection.
const { PNG } = require("C:/Projects/hypercn/node_modules/pngjs");
const fs = require("fs");
const cp = require("child_process");
const UP = "C:/Projects/remocn-upstream";
const HYP = "C:/Projects/hypercn";
const id = process.argv[2] || "micro-scale-fade";
const frame = 36;
const tag = `${id}-${Date.now()}`;
const refPng = `tmp-ref-${tag}.png`;
const tmpDir = `tmp-z-${tag}`;

function fw(png){const{width:W,height:H,data}=png;const o=Buffer.alloc(W*H*4);for(let i=0;i<W*H;i++){const p=i*4;const a=data.length>p+3?data[p+3]/255:1;for(let c=0;c<3;c++)o[p+c]=Math.round(data[p+c]*a+255*(1-a));o[p+3]=255;}return{width:W,height:H,data:o};}
function bbox(img){const{W,H,data}=img;let minX=W,maxX=0,minY=H,maxY=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=(y*W+x)*4;if(data[p]<250||data[p+1]<250||data[p+2]<250){if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;}}return{minX,maxX,minY,maxY};}

cp.execSync(`ffmpeg -y -hide_banner -loglevel error -i "${UP}/out/motion-batch/${id}.mp4" -vf "select=eq(n\\,${frame})" -vframes 1 ${refPng}`, {cwd:HYP});
const ref = fw(PNG.sync.read(fs.readFileSync(refPng)));

cp.execSync(`hyperframes init "${tmpDir}"`, {cwd:HYP, stdio:"ignore"});
fs.copyFileSync(`registry/components/${id}/src/index.html`, `${tmpDir}/index.html`);
cp.execSync(`hyperframes render "${tmpDir}" --format=png-sequence --fps=30`, {cwd:HYP, encoding:"utf8"});
const rdir = cp.execSync(`ls -d renders/${tmpDir}_*`,{cwd:HYP,encoding:"utf8"}).trim().split("\n").pop();
const frames = fs.readdirSync(rdir).filter(f=>f.endsWith(".png")).sort();
const cand = fw(PNG.sync.read(fs.readFileSync(`${rdir}/${frames[frame]}`)));

const b = bbox(ref);
const pad = 12, Z = 4;
const x0 = Math.max(0,b.minX-pad), x1 = Math.min(ref.width,b.maxX+pad);
const y0 = Math.max(0,b.minY-pad), y1 = Math.min(ref.height,b.maxY+pad);
const cw = x1-x0, ch = y1-y0;
const W = cw*Z, Hh = ch*Z;
const sheet = Buffer.alloc(W*Hh*4,255);
function blit(src,sx,sy,dx){for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const sp=((sy+y)*src.width+(sx+x))*4;const dp=((y*Z)*W+((dx+x)*Z))*4;for(let zy=0;zy<Z;zy++)for(let zx=0;zx<Z;zx++){const dp2=dp+((zy*W+zx)*4);for(let c=0;c<3;c++)sheet[dp2+c]=src.data[sp+c];sheet[dp2+3]=255;}}}
blit(ref,x0,y0,0);
blit(cand,x0,y0,cw);
const out1 = `tmp-zoom-${tag}.png`;
fs.writeFileSync(out1, PNG.sync.write({width:W,height:Hh,data:sheet}));
console.log(`wrote ${out1} (${W}x${Hh}) ref bbox w=${b.maxX-b.minX} h=${b.maxY-b.minY}`);
fs.unlinkSync(refPng);
cp.execSync(`rm -rf "${tmpDir}"`,{cwd:HYP});
cp.execSync(`rm -rf "${rdir}"`,{cwd:HYP});
