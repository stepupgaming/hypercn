// Batch: for each of the 14 remaining typography components, produce the
// comparison folder under hypercn/comparisons/<id>/ with reference.mp4,
// candidate.mp4, contact-sheet.png, and per-frame side-by-sides. Also writes
// an exact-compare summary to comparisons/SUMMARY.md.
const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");
const { PNG } = require("C:/Projects/hypercn/node_modules/pngjs");

const HYP = "C:/Projects/hypercn";
const UP = "C:/Projects/remocn-upstream";
const COMP = path.join(HYP, "comparisons");
const ids = ["per-character-rise","bottom-up-letters","top-down-letters","micro-scale-fade","scale-down-fade","blur-out-up","focus-blur-resolve","line-by-line-slide","per-word-crossfade","staggered-fade-up","mask-reveal-up","tracking-in","inline-highlight","strikethrough-replace"];

function flattenWhite(png){const{width:W,height:H,data}=png;const o=Buffer.alloc(W*H*4);for(let i=0;i<W*H;i++){const p=i*4;const a=data.length>p+3?data[p+3]/255:1;for(let c=0;c<3;c++)o[p+c]=Math.round(data[p+c]*a+255*(1-a));o[p+3]=255;}return{width:W,height:H,data:o};}
function listPng(d){return fs.readdirSync(d).filter(f=>f.endsWith(".png")).sort();}

function renderCandidate(id){
  const tmp = path.join(HYP, "tmp-render-" + id);
  fs.rmSync(tmp, { recursive: true, force: true });
  try {
    execSync(`hyperframes init "${tmp}"`, { cwd: HYP, stdio: "ignore" });
  } catch (e) {
    console.log("  init failed:", e.message);
    return null;
  }
  fs.copyFileSync(path.join(HYP,"registry/components",id,"src/index.html"), path.join(tmp,"index.html"));
  const out = execSync(`hyperframes render ${tmp} --format=png-sequence --fps=30 2>&1`,{cwd:HYP,encoding:"utf8"});
  const m = out.match(/renders[\\/][^ \r\n]+/);
  const renderDir = m ? path.join(HYP, m[0].replace(/^renders[\\/]/, "renders"+(path.sep))) : null;
  return renderDir;
}

function makeContactSheet(refDir, candDir, outPath, frames){
  const W=1280,H=720,pad=10,labelH=20;
  const rows=[];
  for(const fr of frames){
    const rw=flattenWhite(PNG.sync.read(fs.readFileSync(path.join(refDir,`f${String(fr).padStart(3,"0")}.png`))));
    const cw=flattenWhite(PNG.sync.read(fs.readFileSync(path.join(candDir,`f${String(fr).padStart(3,"0")}.png`))));
    const rowW=W*3+pad*2, rowH=H+labelH;
    const row=Buffer.alloc(rowW*rowH*4,255);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){const si=(y*W+x)*4;
      let di=(y*rowW+x)*4;row[di]=rw.data[si];row[di+1]=rw.data[si+1];row[di+2]=rw.data[si+2];row[di+3]=255;
      di=(y*rowW+(W+pad)+x)*4;row[di]=cw.data[si];row[di+1]=cw.data[si+1];row[di+2]=cw.data[si+2];row[di+3]=255;
      di=(y*rowW+(2*W+2*pad)+x)*4;let d=0;for(let c=0;c<3;c++)d=Math.max(d,Math.abs(rw.data[si+c]-cw.data[si+c]));
      if(d===0){row[di]=255;row[di+1]=255;row[di+2]=255;row[di+3]=255;}else{row[di]=255;row[di+1]=Math.max(0,90-d);row[di+2]=Math.max(0,90-d);row[di+3]=255;}}
    rows.push({rowW,rowH,data:row});
  }
  const totalW=rows[0].rowW, totalH=rows.reduce((a,r)=>a+r.rowH+pad,0);
  const sheet=Buffer.alloc(totalW*totalH*4,255);
  let oy=0;
  for(const r of rows){for(let y=0;y<r.rowH;y++)for(let x=0;x<r.rowW;x++){const si=(y*r.rowW+x)*4;const di=((oy+y)*totalW+x)*4;sheet[di]=r.data[si];sheet[di+1]=r.data[si+1];sheet[di+2]=r.data[si+2];sheet[di+3]=255;}oy+=r.rowH+pad;}
  fs.writeFileSync(outPath, PNG.sync.write({width:totalW,height:totalH,data:sheet}));
}

const summary=[];
for(const id of ids){
  console.log("=== "+id+" ===");
  const refMp4=path.join(UP,`out/motion-batch-hfflags/${id}.mp4`);
  if(!fs.existsSync(refMp4)){console.log("  NO REFERENCE — skip");summary.push(`| ${id} | SKIP (no ref) | | | |`);continue;}
  const renderDir=renderCandidate(id);
  if(!renderDir){console.log("  candidate render failed");summary.push(`| ${id} | FAIL render | | | |`);continue;}
  const candFramesDir=path.join(COMP,id,"_cand_frames");
  fs.mkdirSync(candFramesDir,{recursive:true});
  const srcs=listPng(renderDir);
  srcs.forEach((f,i)=>fs.copyFileSync(path.join(renderDir,f),path.join(candFramesDir,`f${String(i+1).padStart(3,"0")}.png`)));
  // extract reference frames
  const refFramesDir=path.join(COMP,id,"_ref_frames");
  fs.mkdirSync(refFramesDir,{recursive:true});
  execSync(`ffmpeg -hide_banner -loglevel error -i "${refMp4}" -vsync 0 "${refFramesDir}/f%03d.png"`,{cwd:UP});
  const nRef=listPng(refFramesDir).length, nCand=listPng(candFramesDir).length;
  const n=Math.min(nRef,nCand);
  // exact compare
  let diffPix=0,diffFrames=0,maxCh=0;
  const sel=[1,Math.round(n/3),Math.round(2*n/3),Math.max(1,n-1)];
  for(let i=1;i<=n;i++){
    const rw=flattenWhite(PNG.sync.read(fs.readFileSync(path.join(refFramesDir,`f${String(i).padStart(3,"0")}.png`))));
    const cw=flattenWhite(PNG.sync.read(fs.readFileSync(path.join(candFramesDir,`f${String(i).padStart(3,"0")}.png`))));
    let fp=0,mc=0;
    for(let p=0;p<rw.data.length;p+=4){for(let c=0;c<3;c++){const d=Math.abs(rw.data[p+c]-cw.data[p+c]);if(d>0)fp++;if(d>mc)mc=d;}}
    if(fp>0)diffFrames++;
    diffPix+=fp; if(mc>maxCh)maxCh=mc;
  }
  // contact sheet (selected frames)
  const sheetDir=path.join(COMP,id);
  fs.mkdirSync(sheetDir,{recursive:true});
  makeContactSheet(refFramesDir,candFramesDir,path.join(sheetDir,"contact-sheet.png"),sel);
  // candidate mp4: flatten alpha->white in Node (deterministic), then fast encode
  const whiteDir=path.join(COMP,id,"_cand_white");
  fs.mkdirSync(whiteDir,{recursive:true});
  listPng(candFramesDir).forEach((f,i)=>{
    const flat=flattenWhite(PNG.sync.read(fs.readFileSync(path.join(candFramesDir,f))));
    fs.writeFileSync(path.join(whiteDir,`frame_${String(i+1).padStart(6,"0")}.png`), PNG.sync.write(flat));
  });
  execSync(`ffmpeg -y -hide_banner -loglevel error -framerate 30 -i "${whiteDir}/frame_%06d.png" -c:v libx264 -pix_fmt yuv420p "${sheetDir}/candidate.mp4"`,{cwd:HYP,stdio:"ignore"});
  fs.rmSync(whiteDir,{recursive:true,force:true});
  // copy reference mp4
  fs.copyFileSync(refMp4, path.join(sheetDir,"reference.mp4"));
  // cleanup scratch frames
  fs.rmSync(refFramesDir,{recursive:true,force:true});
  fs.rmSync(candFramesDir,{recursive:true,force:true});
  const status = diffPix===0 ? "EXACT" : "NOT EXACT";
  console.log(`  ref=${nRef} cand=${nCand} diffFrames=${diffFrames}/${n} diffPixels=${diffPix} maxCh=${maxCh} ${status}`);
  summary.push(`| ${id} | ${status} | ${n} | ${diffFrames} | ${diffPix} | ${maxCh} |`);
}
fs.writeFileSync(path.join(COMP,"SUMMARY.md"),"# Typography batch — exact cross-engine comparison\n\n| component | status | frames | diffFrames | diffPixels | maxChannelDiff |\n|---|---|---|---|---|---|\n"+summary.join("\n")+"\n");
console.log("\nWROTE comparisons/SUMMARY.md");
