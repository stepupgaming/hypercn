// Render a component's port and report settled-frame (f36) nonwhite pixel count + bbox.
const { PNG } = require("C:/Projects/hypercn/node_modules/pngjs");
const fs = require("fs");
const cp = require("child_process");
const HYP = "C:/Projects/hypercn";
const id = process.argv[2] || "micro-scale-fade";
const frame = 36;
function fw(png){const{width:W,height:H,data}=png;const o=Buffer.alloc(W*H*4);for(let i=0;i<W*H;i++){const p=i*4;const a=data.length>p+3?data[p+3]/255:1;for(let c=0;c<3;c++)o[p+c]=Math.round(data[p+c]*a+255*(1-a));o[p+3]=255;}return{width:W,height:H,data:o};}
function bb(img){const{W,H,data}=img;let n=0,minX=W,maxX=0,minY=H,maxY=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=(y*W+x)*4;if(data[p]<250||data[p+1]<250||data[p+2]<250){n++;if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;}}return{n,w:maxX-minX,h:maxY-minY};}
const tag = `${id}-${Date.now()}`;
const tmpDir = `tmp-c-${tag}`;
cp.execSync(`hyperframes init "${tmpDir}"`, {cwd:HYP, stdio:"ignore"});
fs.copyFileSync(`registry/components/${id}/src/index.html`, `${tmpDir}/index.html`);
cp.execSync(`hyperframes render "${tmpDir}" --format=png-sequence --fps=30`, {cwd:HYP, encoding:"utf8"});
const rdir = cp.execSync(`ls -d renders/${tmpDir}_*`,{cwd:HYP,encoding:"utf8"}).trim().split("\n").pop();
const frames = fs.readdirSync(rdir).filter(f=>f.endsWith(".png")).sort();
const img = fw(PNG.sync.read(fs.readFileSync(`${rdir}/${frames[frame]}`)));
console.log(`${id} f${frame}: cand n=${bb(img).n} w=${bb(img).w} h=${bb(img).h}`);
cp.execSync(`rm -rf "${tmpDir}"`,{cwd:HYP});
cp.execSync(`rm -rf "${rdir}"`,{cwd:HYP});
