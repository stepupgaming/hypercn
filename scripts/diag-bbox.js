// Simpler: render candidate frame 37 via HF, compare bbox sizes with ref frame 37.
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const { PNG } = require("C:/Projects/hypercn/node_modules/pngjs");
const HYP="C:/Projects/hypercn", UP="C:/Projects/remocn-upstream";
const id=process.argv[2];
function fw(png){const{width:W,height:H,data}=png;const o=Buffer.alloc(W*H*4);for(let i=0;i<W*H;i++){const p=i*4;const a=data.length>p+3?data[p+3]/255:1;for(let c=0;c<3;c++)o[p+c]=Math.round(data[p+c]*a+255*(1-a));o[p+3]=255;}return{width:W,height:H,data:o};}
function bbox(img){const{W,H,data}=img;let minX=W,maxX=0,minY=H,maxY=0,n=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=(y*W+x)*4;if(data[p]<250||data[p+1]<250||data[p+2]<250){if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;n++;}}return{minX,maxX,minY,maxY,n};}
const refMp4=path.join(UP,`out/motion-batch-hfflags/${id}.mp4`);
const refDir=path.join(HYP,"tmp-sr");fs.rmSync(refDir,{recursive:true,force:true});fs.mkdirSync(refDir,{recursive:true});
execSync(`ffmpeg -hide_banner -loglevel error -i "${refMp4}" -vf "select=eq(n\\,36)" -vframes 1 "${refDir}/r.png"`,{cwd:UP});
const ref=fw(PNG.sync.read(fs.readFileSync(refDir+"/r.png")));
const br=bbox(ref);
const tmp=path.join(HYP,"tmp-sc-"+id);fs.rmSync(tmp,{recursive:true,force:true});
execSync(`hyperframes init "${tmp}"`,{cwd:HYP,stdio:"ignore"});
fs.copyFileSync(path.join(HYP,"registry/components",id,"src/index.html"),path.join(tmp,"index.html"));
const out=execSync(`hyperframes render "${tmp}" --format=png-sequence --fps=30 2>&1`,{cwd:HYP,encoding:"utf8"});
const m=out.match(/renders[\\/][^ \r\n]+/);const candDir=m?path.join(HYP,m[0]):null;
const frames=fs.readdirSync(candDir).filter(f=>f.endsWith(".png")).sort();
const cand=fw(PNG.sync.read(fs.readFileSync(path.join(candDir,frames[36]))));
const bc=bbox(cand);
console.log(`${id}: ref bbox w=${br.maxX-br.minX} h=${br.maxY-br.minY} n=${br.n}`);
console.log(`${id}: cand bbox w=${bc.maxX-bc.minX} h=${bc.maxY-bc.minY} n=${bc.n}`);
fs.rmSync(refDir,{recursive:true,force:true});fs.rmSync(tmp,{recursive:true,force:true});if(candDir)fs.rmSync(candDir,{recursive:true,force:true});
