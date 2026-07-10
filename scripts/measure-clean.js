// Clean ref-vs-candidate pixel/bbox measurement using execFileSync (no shell escaping).
const { PNG } = require("C:/Projects/hypercn/node_modules/pngjs");
const fs = require("fs");
const cp = require("child_process");
const UP = "C:/Projects/remocn-upstream";
const HYP = "C:/Projects/hypercn";
let id = process.argv[2] || "micro-scale-fade";
let frame = 36;

function fw(png){const{width:W,height:H,data}=png;const o=Buffer.alloc(W*H*4);for(let i=0;i<W*H;i++){const p=i*4;const a=data.length>p+3?data[p+3]/255:1;for(let c=0;c<3;c++)o[p+c]=Math.round(data[p+c]*a+255*(1-a));o[p+3]=255;}return{width:W,height:H,data:o};}
function bb(img){const{W,H,data}=img;let n=0,minX=W,maxX=0,minY=H,maxY=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=(y*W+x)*4;if(data[p]<250||data[p+1]<250||data[p+2]<250){n++;if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;}}return{n,w:maxX-minX,h:maxY-minY};}
function extract(mp4, f, out){ cp.execSync(`ffmpeg -y -hide_banner -loglevel error -i "${mp4}" -vf "select=eq(n\\,${f})" -vframes 1 ${out}`, {cwd:HYP}); }

// reference (default remotion)
const refMp4 = `${UP}/out/motion-batch/${id}.mp4`;
const refPng = `tmp-r-${id}.png`;
extract(refMp4, frame, refPng);
const ref = fw(PNG.sync.read(fs.readFileSync(refPng)));

// candidate: render with embedded-font port
const tag = `${id}-${Date.now()}`;
const tmpDir = `tmp-m-${tag}`;
cp.execSync(`hyperframes init "${tmpDir}"`, {cwd:HYP, stdio:"ignore"});
fs.copyFileSync(`registry/components/${id}/src/index.html`, `${tmpDir}/index.html`);
cp.execSync(`hyperframes render "${tmpDir}" --format=png-sequence --fps=30`, {cwd:HYP, encoding:"utf8"});
const rdir = cp.execSync(`ls -d renders/${tmpDir}_*`,{cwd:HYP,encoding:"utf8"}).trim().split("\n").pop();
const frames = fs.readdirSync(rdir).filter(f=>f.endsWith(".png")).sort();
const cand = fw(PNG.sync.read(fs.readFileSync(`${rdir}/${frames[frame]}`)));

console.log(`${id} f${frame}: ref n=${bb(ref).n} w=${bb(ref).w} h=${bb(ref).h} | cand n=${bb(cand).n} w=${bb(cand).w} h=${bb(cand).h}`);
const ratio = (bb(cand).n / bb(ref).n * 100).toFixed(1);
console.log(`candidate/reference pixel ratio = ${ratio}%`);
fs.unlinkSync(refPng);
cp.execSync(`rm -rf "${tmpDir}"`,{cwd:HYP});
cp.execSync(`rm -rf "${rdir}"`,{cwd:HYP});
