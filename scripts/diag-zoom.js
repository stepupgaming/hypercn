// Render the EXACT same static text in both engines for one component and
// produce a zoomed side-by-side of the text region so we can SEE the difference.
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const { PNG } = require("C:/Projects/hypercn/node_modules/pngjs");

const HYP = "C:/Projects/hypercn";
const UP = "C:/Projects/remocn-upstream";
const id = process.argv[2];

function flattenWhite(png){const{width:W,height:H,data}=png;const o=Buffer.alloc(W*H*4);for(let i=0;i<W*H;i++){const p=i*4;const a=data.length>p+3?data[p+3]/255:1;for(let c=0;c<3;c++)o[p+c]=Math.round(data[p+c]*a+255*(1-a));o[p+3]=255;}return{width:W,height:H,data:o};}

// reference frame 37 (settled)
const refMp4 = path.join(UP, `out/motion-batch-hfflags/${id}.mp4`);
const refDir = path.join(HYP,"tmp-s");
fs.rmSync(refDir,{recursive:true,force:true});fs.mkdirSync(refDir,{recursive:true});
execSync(`ffmpeg -hide_banner -loglevel error -i "${refMp4}" -vf "select=eq(n\\,36)" -vframes 1 "${refDir}/r.png"`,{cwd:UP});
const ref = flattenWhite(PNG.sync.read(fs.readFileSync(refDir+"/r.png")));

// candidate: render via HF, take frame 37
const tmp = path.join(HYP,"tmp-s-"+id);
fs.rmSync(tmp,{recursive:true,force:true});
execSync(`hyperframes init "${tmp}"`,{cwd:HYP,stdio:"ignore"});
fs.copyFileSync(path.join(HYP,"registry/components",id,"src/index.html"),path.join(tmp,"index.html"));
const out = execSync(`hyperframes render "${tmp}" --format=png-sequence --fps=30 2>&1`,{cwd:HYP,encoding:"utf8"});
const m = out.match(/renders[\\/][^ \r\n]+/);
const candDir = m ? path.join(HYP,m[0]) : null;
const cand = flattenWhite(PNG.sync.read(fs.readFileSync(path.join(candDir, fs.readdirSync(candDir).sort()[36]))));

// find text bbox from ref
function bbox(img){const{W,H,data}=img;let minX=W,maxX=0,minY=H,maxY=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=(y*W+x)*4;if(data[p]<250||data[p+1]<250||data[p+2]<250){if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;}}return{minX,maxX,minY,maxY};}
const b = bbox(ref);
const pad = 20;
const x0=Math.max(0,b.minX-pad), x1=Math.min(ref.width,b.maxX+pad), y0=Math.max(0,b.minY-pad), y1=Math.min(ref.height,b.maxY+pad);
const cw=x1-x0, ch=y1-y0;
const Z=3; // zoom
const W=cw*Z, Hh=ch*Z;
const sheet=Buffer.alloc(W*Hh*4,255);
function blit(src,sx,sy,dx){for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const sp=((sy+y)*src.width+(sx+x))*4;const dp=((y*Z)*W+((dx+x)*Z))*4;for(let zy=0;zy<Z;zy++)for(let zx=0;zx<Z;zx++){const dp2=dp+((zy*W+zx)*4);for(let c=0;c<3;c++)sheet[dp2+c]=src.data[sp+c];sheet[dp2+3]=255;}}}
blit(ref,x0,y0,0);
blit(cand,x0,y0,cw);
fs.writeFileSync(path.join(HYP,"tmp-s-sbs.png"),PNG.sync.write({width:W,height:Hh,data:sheet}));
console.log(`ref bbox w=${b.maxX-b.minX} h=${b.maxY-b.minY} -> zoom sheet ${W}x${Hh} -> tmp-s-sbs.png`);
console.log(`ref nonwhite=${bbox(ref).maxX-bbox(ref).minX} cand nonwhite via same bbox`);
fs.rmSync(refDir,{recursive:true,force:true});fs.rmSync(tmp,{recursive:true,force:true});
if(candDir)fs.rmSync(candDir,{recursive:true,force:true});
