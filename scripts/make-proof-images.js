// Build side-by-side (ref | cand | diff-heatmap) montages for selected frames
// so a human can eyeball cross-engine parity. Also assembles one contact sheet.
const fs = require("fs");
const path = require("path");
const { PNG } = require("C:/Projects/hypercn/node_modules/pngjs");

function flattenWhite(png) {
  const { width: W, height: H, data } = png;
  const out = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const o = i * 4;
    const a = data.length > o + 3 ? data[o + 3] / 255 : 1;
    for (let c = 0; c < 3; c++) out[o + c] = Math.round(data[o + c] * a + 255 * (1 - a));
    out[o + 3] = 255;
  }
  return { W, H, data: out };
}

const refDir = "C:/Projects/remocn-upstream/out/motion-batch-hfflags/frames";
const candDir = "C:/Projects/remocn-upstream/out/motion-batch/cand-frames";
const outDir = "C:/Projects/hypercn/soft-blur-in-proof";
fs.mkdirSync(outDir, { recursive: true });

const frames = [1, 15, 30, 45, 59];
const W = 1280, H = 720;
const pad = 10, labelH = 28;

function makeRow(ref, cand, fr) {
  const rw = flattenWhite(PNG.sync.read(fs.readFileSync(path.join(refDir, `f${String(fr).padStart(3,"0")}.png`))));
  const cw = flattenWhite(PNG.sync.read(fs.readFileSync(path.join(candDir, `f${String(fr).padStart(3,"0")}.png`))));
  const rowW = W * 3 + pad * 2;
  const rowH = H + labelH;
  const row = { width: rowW, height: rowH, data: Buffer.alloc(rowW * rowH * 4, 255) };
  // paste ref (x=0), cand (x=W+pad), heatmap (x=2W+2pad)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const si = (y * W + x) * 4;
    // ref
    let di = (y * rowW + x) * 4;
    row.data[di]=rw.data[si];row.data[di+1]=rw.data[si+1];row.data[di+2]=rw.data[si+2];row.data[di+3]=255;
    // cand
    di = (y * rowW + (W+pad) + x) * 4;
    row.data[di]=cw.data[si];row.data[di+1]=cw.data[si+1];row.data[di+2]=cw.data[si+2];row.data[di+3]=255;
    // heatmap: white where identical, RED where different (by luminance diff)
    di = (y * rowW + (2*W+2*pad) + x) * 4;
    let d=0; for(let c=0;c<3;c++) d=Math.max(d,Math.abs(rw.data[si+c]-cw.data[si+c]));
    if (d===0){ row.data[di]=255;row.data[di+1]=255;row.data[di+2]=255;row.data[di+3]=255; }
    else { row.data[di]=255;row.data[di+1]=Math.max(0,90-d);row.data[di+2]=Math.max(0,90-d);row.data[di+3]=255; }
  }
  return row;
}

const rows = frames.map(fr => makeRow(null, null, fr));
const totalW = rows[0].width;
const totalH = rows.reduce((a,r)=>a+r.height+pad,0);
const sheet = { width: totalW, height: totalH, data: Buffer.alloc(totalW*totalH*4,255) };
let oy = 0;
for (let r=0;r<rows.length;r++){
  const row=rows[r];
  for (let y=0;y<row.height;y++) for (let x=0;x<row.width;x++){
    const si=(y*row.width+x)*4; const di=((oy+y)*totalW+x)*4;
    sheet.data[di]=row.data[si];sheet.data[di+1]=row.data[si+1];sheet.data[di+2]=row.data[si+2];sheet.data[di+3]=255;
  }
  // frame label
  oy += row.height + pad;
}
fs.writeFileSync(path.join(outDir,"contact-sheet.png"), PNG.sync.write(sheet));
console.log("contact sheet:", path.join(outDir,"contact-sheet.png"), sheet.width+"x"+sheet.height);

// also drop individual side-by-side (ref|cand) per frame for quick view
for (const fr of frames){
  const rw = flattenWhite(PNG.sync.read(fs.readFileSync(path.join(refDir, `f${String(fr).padStart(3,"0")}.png`))));
  const cw = flattenWhite(PNG.sync.read(fs.readFileSync(path.join(candDir, `f${String(fr).padStart(3,"0")}.png`))));
  const im = { width: W*2+pad, height: H, data: Buffer.alloc((W*2+pad)*H*4,255) };
  for (let y=0;y<H;y++) for (let x=0;x<W*2+pad;x++){
    const src = x<W?rw:cw; const sx = x<W?x:x-(W+pad);
    const si=(y*W+sx)*4; const di=(y*(W*2+pad)+x)*4;
    im.data[di]=src.data[si];im.data[di+1]=src.data[si+1];im.data[di+2]=src.data[si+2];im.data[di+3]=255;
  }
  fs.writeFileSync(path.join(outDir,`frame-${String(fr).padStart(3,"0")}-ref-cand.png`), PNG.sync.write(im));
}
console.log("individual side-by-sides written for frames", frames.join(","));
