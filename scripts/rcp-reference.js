// CPU reference for the remocn duotone shader port.
// Replicates the EXACT GLSL math (mediump float) so we can verify the GPU
// HyperFrames render matches the shader's defined behavior pixel-by-pixel.
const fs = require("fs");
const { PNG } = require("pngjs");

const W = 640, H = 360;
const hexToVec3 = (hex) => {
  const h = hex.replace("#", "");
  return [parseInt(h.substr(0,2),16)/255, parseInt(h.substr(2,2),16)/255, parseInt(h.substr(4,2),16)/255];
};
const LOW = hexToVec3("#08080a"), MID = hexToVec3("#3b82f6"), HIGH = hexToVec3("#60a5fa"), MP = 0.45;
// GPU mediump has limited precision; emulate with Float32 rounding to 16-bit-ish.
const q = (x) => { const f = new Float32Array([x]); return f[0]; };

function sourcePixel(x, y) {
  const luma = y/(H-1);
  const r = Math.round(luma*255*0.9+20);
  const g = Math.round((x/W)*255*0.6+20);
  const b = Math.round((1-luma)*255*0.5+10);
  return [r,g,b,255];
}
function duotone(r,g,b) {
  const lr = q(r/255), lg = q(g/255), lb = q(b/255);
  const luma = q(lr*0.299 + lg*0.587 + lb*0.114);
  let fr, fg, fb;
  if (luma < MP) {
    const t = q(luma / Math.max(MP, 0.01));
    fr = q(LOW[0] + (MID[0]-LOW[0])*t);
    fg = q(LOW[1] + (MID[1]-LOW[1])*t);
    fb = q(LOW[2] + (MID[2]-LOW[2])*t);
  } else {
    const t = q((luma - MP) / Math.max(1.0 - MP, 0.01));
    fr = q(MID[0] + (HIGH[0]-MID[0])*t);
    fg = q(MID[1] + (HIGH[1]-MID[1])*t);
    fb = q(MID[2] + (HIGH[2]-MID[2])*t);
  }
  return [Math.round(fr*255), Math.round(fg*255), Math.round(fb*255), 255];
}

const out = new PNG({ width: W, height: H });
for (let y=0;y<H;y++) for (let x=0;x<W;x++) {
  const [r,g,b] = sourcePixel(x,y);
  const [or,og,ob] = duotone(r,g,b);
  const i = (y*W+x)*4;
  out.data[i]=or; out.data[i+1]=og; out.data[i+2]=ob; out.data[i+3]=255;
}
fs.writeFileSync("registry/components/remocn-color-panels/parity/reference.png", PNG.sync.write(out));
console.log("CPU reference written");
