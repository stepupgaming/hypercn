// Measure nonwhite pixel count + text bbox width/height of a settled frame
// from any mp4 (reference rendered by any method).
const { PNG } = require("C:/Projects/hypercn/node_modules/pngjs");
const fs = require("fs");
const cp = require("child_process");
const mp4 = process.argv[2];
const frame = process.argv[3] ? parseInt(process.argv[3]) : 36;
const tmp = "tmp-measure.png";
cp.execSync(`ffmpeg -hide_banner -loglevel error -i "${mp4}" -vf select=eq(n\\,${frame}) -vframes 1 ${tmp}`, { cwd: "C:/Projects/hypercn" });
function fw(png){const{width:W,height:H,data}=png;const o=Buffer.alloc(W*H*4);for(let i=0;i<W*H;i++){const p=i*4;const a=data.length>p+3?data[p+3]/255:1;for(let c=0;c<3;c++)o[p+c]=Math.round(data[p+c]*a+255*(1-a));o[p+3]=255;}return{width:W,height:H,data:o};}
function bb(img){const{W,H,data}=img;let n=0,minX=W,maxX=0,minY=H,maxY=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=(y*W+x)*4;if(data[p]<250||data[p+1]<250||data[p+2]<250){n++;if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y;}}return{n,w:maxX-minX,h:maxY-minY};}
const img = fw(PNG.sync.read(fs.readFileSync(tmp)));
console.log(`${mp4.split(/[\\/]/).pop()} f${frame}: n=${bb(img).n} w=${bb(img).w} h=${bb(img).h}`);
fs.unlinkSync(tmp);
