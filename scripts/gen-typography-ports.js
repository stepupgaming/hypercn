// Generates HyperFrames ports for the 15-component typography batch from exact
// Remotion specs. jsInit runs once (DOM build + easing consts). js runs per
// frame (compute from `frame`, apply styles). Mirrors soft-blur-in's validated
// cubic-bezier + interpolate math with identical pinned Geist font.
const fs = require("fs");
const path = require("path");

const REG = "C:/Projects/hypercn/registry/components";
const GEIST_B64 = fs.readFileSync("assets/geist/geist-latin.woff2").toString("base64");
const GEIST = `    @font-face{font-family:"Geist";src:url("data:font/woff2;base64,${GEIST_B64}") format("woff2");font-weight:100 900;font-style:normal;}`;

const CORE = `
      function cubicBezier(x1,y1,x2,y2){const cx=3*x1,bx=3*(x2-x1)-cx,ax=1-cx-bx;const cy=3*y1,by=3*(y2-y1)-cy,ay=1-cy-by;const sx=t=>((ax*t+bx)*t+cx)*t;const sy=t=>((ay*t+by)*t+cy)*t;const dx=t=>(3*ax*t+2*bx)*t+cx;function solve(x){let t=x;for(let i=0;i<8;i++){const xv=sx(t)-x;if(Math.abs(xv)<1e-6)return t;const d=dx(t);if(Math.abs(d)<1e-6)break;t-=xv/d;}let lo=0,hi=1;t=x;while(lo<hi){const xv=sx(t);if(Math.abs(xv-x)<1e-6)return t;if(x>xv)lo=t;else hi=t;t=(lo+hi)/2;}return t;}return x=>x<=0?0:x>=1?1:sy(solve(x));}
      function interp(x,a,b,c,d,ease){if(x<=a)return c;if(x>=b)return d;const t=(x-a)/(b-a);const e=ease?ease(t):t;return c+(d-c)*e;}
`;

function wrapper(id, dur, spec) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"/><title>${id}</title>
<style>
${GEIST}
html,body{margin:0;padding:0;width:1280px;height:720px;overflow:hidden;background:#ffffff;--font-geist-sans:"Geist";}
#stage{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#ffffff;}
#text{font-size:${spec.fs||72}px;font-weight:${spec.fw||600};color:#171717;letter-spacing:${spec.ls||"-0.05em"};${spec.lh?"line-height:"+spec.lh+";":""}${spec.ta?"text-align:"+spec.ta+";":""}font-family:"Geist",-apple-system,sans-serif;}
.ch{display:inline-block;white-space:pre;backface-visibility:hidden;transform-origin:50% 55%;}
</style></head><body>
<div id="stage" data-composition-id="${id}" data-start="0" data-width="1280" data-height="720" data-duration="${(dur/30).toFixed(3)}" data-fps="30" data-text="">
<span id="text">${spec.html}</span>
</div>
<script>${CORE}
const stage=document.querySelector("#stage");
const span=document.querySelector("#text");
${spec.jsInit}
function renderAtFrame(frame){${spec.js}}
window.__timelines=window.__timelines||{};
window.__timelines["${id}"]={paused:true,seek(t){renderAtFrame(Math.round(t*30));return this;},add(){return this;},to(){return this;},from(){return this;},fromTo(){return this;},set(){return this;},play(){return this;},pause(){return this;},progress(){return this;},time(){return this;},totalDuration(){return ${(dur/30).toFixed(3)};}};
renderAtFrame(0);
</script></body></html>`;
}

const specs = {
  "soft-blur-in": { dur:60, fs:72, fw:600, ls:"-0.05em", text:"Think different.", html:'<span class="ch"></span>',
    jsInit:`const text=stage.dataset.text;const chars=Array.from(text);span.innerHTML=chars.map((c,i)=>'<span class="ch" data-i="'+i+'">'+c+'</span>').join("");const els=Array.from(span.querySelectorAll(".ch"));const CHAR_DUR=27,STAGGER=1;const ease=cubicBezier(0.22,1,0.36,1);`,
    js:`els.forEach((el,i)=>{const local=frame-i*STAGGER;if(local<0){el.style.opacity="0";el.style.transform="translateY(16px)";return;}const o=interp(local,0,CHAR_DUR,0,1,ease);const y=interp(local,0,CHAR_DUR,16,0,ease);el.style.opacity=String(o);el.style.transform="translateY("+y+"px)";});` },
  "per-character-rise": { dur:60, fs:72, fw:600, ls:"-0.05em", text:"One more thing.", html:'<span class="ch"></span>',
    jsInit:`const text=stage.dataset.text;const chars=Array.from(text);span.innerHTML=chars.map((c,i)=>'<span class="ch" data-i="'+i+'">'+c+'</span>').join("");const els=Array.from(span.querySelectorAll(".ch"));const CHAR_DUR=27,STAGGER=1;const ease=cubicBezier(0.22,1,0.36,1);`,
    js:`els.forEach((el,i)=>{const local=frame-i*STAGGER;if(local<0){el.style.opacity="0";el.style.transform="translateY(16px)";return;}const o=interp(local,0,CHAR_DUR,0,1,ease);const y=interp(local,0,CHAR_DUR,16,0,ease);el.style.opacity=String(o);el.style.transform="translateY("+y+"px)";});` },
  "bottom-up-letters": { dur:60, fs:72, fw:600, ls:"-0.05em", text:"Shift", html:'<span class="ch"></span>',
    jsInit:`const text=stage.dataset.text;const chars=Array.from(text);span.innerHTML=chars.map((c,i)=>'<span class="ch" data-i="'+i+'">'+c+'</span>').join("");const els=Array.from(span.querySelectorAll(".ch"));const CHAR_DUR=12,STAGGER=3,DIST=46;const ease=cubicBezier(0.18,1,0.32,1);`,
    js:`els.forEach((el,i)=>{const local=frame-i*STAGGER;if(local<0){el.style.opacity="0";el.style.transform="translateY("+DIST+"px)";return;}const o=interp(local,0,CHAR_DUR,0,1,ease);const y=interp(local,0,CHAR_DUR,DIST,0,ease);el.style.opacity=String(o);el.style.transform="translateY("+y+"px)";});` },
  "top-down-letters": { dur:60, fs:72, fw:600, ls:"-0.05em", text:"Signal", html:'<span class="ch"></span>',
    jsInit:`const text=stage.dataset.text;const chars=Array.from(text);span.innerHTML=chars.map((c,i)=>'<span class="ch" data-i="'+i+'">'+c+'</span>').join("");const els=Array.from(span.querySelectorAll(".ch"));const CHAR_DUR=12,STAGGER=3,DIST=46;const ease=cubicBezier(0.18,1,0.32,1);`,
    js:`els.forEach((el,i)=>{const local=frame-i*STAGGER;if(local<0){el.style.opacity="0";el.style.transform="translateY("+(-DIST)+"px)";return;}const o=interp(local,0,CHAR_DUR,0,1,ease);const y=interp(local,0,CHAR_DUR,-DIST,0,ease);el.style.opacity=String(o);el.style.transform="translateY("+y+"px)";});` },
  "micro-scale-fade": { dur:60, fs:72, fw:600, ls:"-0.03em", text:"Welcome to motion.", html:"Welcome to motion.",
    jsInit:`const ease=cubicBezier(0.32,0.72,0,1);`,
    js:`const o=interp(frame,0,18,0,1,ease);const s=interp(frame,0,18,0.96,1,ease);span.style.opacity=String(o);span.style.transform="scale("+s+")";` },
  "scale-down-fade": { dur:90, fs:72, fw:600, ls:"-0.03em", text:"Quietly refined.", html:"Quietly refined.",
    jsInit:`const DUR=90;const enterDur=16,exitDur=11;const exitStart=Math.max(enterDur,DUR-exitDur);const eIn=cubicBezier(0.22,1,0.36,1);const eOut=cubicBezier(0.64,0,0.78,0);`,
    js:`const enterP=interp(frame,0,enterDur,0,1,eIn);const exitP=interp(frame,exitStart,DUR,0,1,eOut);const o=enterP*(1-exitP);const yE=interp(frame,0,enterDur,8,0,eIn);const yX=interp(frame,exitStart,DUR,0,-8,eOut);const y=yE+yX;const sE=interp(frame,0,enterDur,1.04,1,eIn);const sX=interp(frame,exitStart,DUR,0,-0.06,eOut);const sc=sE+sX;span.style.opacity=String(o);span.style.transform="translateY("+y+"px) scale("+sc+")";` },
  "blur-out-up": { dur:90, fs:72, fw:600, ls:"-0.03em", text:"Clear in, airy out.", html:'<span class="wd"></span>',
    jsInit:`const text=stage.dataset.text;const words=text.split(" ");span.innerHTML=words.map((w,i)=>'<span class="wd" data-i="'+i+'">'+w+'</span>').join(" ");const els=Array.from(span.querySelectorAll(".wd"));els.forEach(e=>e.style.marginRight="0.25em");const enterDur=17,exitDur=14,STAG=1;const eIn=cubicBezier(0.22,1,0.36,1);const eOut=cubicBezier(0.64,0,0.78,0);const enterEnd=enterDur+(words.length-1)*STAG;const DUR=90;const exitStart=Math.max(enterEnd,DUR-exitDur-(words.length-1)*STAG);`,
    js:`els.forEach((el,i)=>{const eL=frame-i*STAG;const xL=frame-exitStart-i*STAG;const eP=interp(eL,0,enterDur,0,1,eIn);const xP=interp(xL,0,exitDur,0,1,eOut);const o=eP*(1-xP);const yE=interp(eL,0,enterDur,10,0,eIn);const yX=interp(xL,0,exitDur,0,-14,eOut);const y=yE+yX;const bE=interp(eL,0,enterDur,6,0,eIn);const bX=interp(xL,0,exitDur,0,8,eOut);const b=bE+bX;el.style.opacity=String(o);el.style.transform="translateY("+y+"px)";el.style.filter="blur("+b+"px)";});` },
  "focus-blur-resolve": { dur:90, fs:72, fw:600, ls:"-0.03em", text:"Focus resolves clearly.", html:"Focus resolves clearly.",
    jsInit:`const DUR=90;const blur=14;const enterDur=23,exitDur=16;const exitStart=Math.max(enterDur,DUR-exitDur);const eIn=cubicBezier(0.22,1,0.36,1);const eOut=cubicBezier(0.64,0,0.78,0);`,
    js:`const enterP=interp(frame,0,enterDur,0,1,eIn);const exitP=interp(frame,exitStart,DUR,0,1,eOut);const o=enterP*(1-exitP);const yE=interp(frame,0,enterDur,14,0,eIn);const yX=interp(frame,exitStart,DUR,0,-10,eOut);const y=yE+yX;const bE=interp(frame,0,enterDur,blur,0,eIn);const bX=interp(frame,exitStart,DUR,0,10,eOut);const b=bE+bX;const s=interp(frame,0,enterDur,1.01,1,eIn);span.style.opacity=String(o);span.style.transform="translateY("+y+"px) scale("+s+")";span.style.filter="blur("+b+"px)";` },
  "line-by-line-slide": { dur:90, fs:72, fw:600, ls:"-0.03em", lh:1.1, ta:"left", text:"Think different.\nDo more.", html:'<span class="ln"></span>',
    jsInit:`const text=stage.dataset.text;const lines=text.split("\\n");span.style.textAlign="left";span.style.lineHeight="1.1";span.innerHTML=lines.map((l,i)=>'<span class="ln" data-i="'+i+'" style="display:block;transform-origin:0% 50%;">'+l+'</span>').join("");const els=Array.from(span.querySelectorAll(".ln"));const enterDur=27,exitDur=18,eStag=4,xStag=2,DIST=48;const eIn=cubicBezier(0.22,1,0.36,1);const eOut=cubicBezier(0.64,0,0.78,0);const enterEnd=enterDur+(lines.length-1)*eStag;const DUR=90;const exitStart=Math.max(enterEnd,DUR-exitDur-(lines.length-1)*xStag);`,
    js:`els.forEach((el,i)=>{const eL=frame-i*eStag;const xL=frame-exitStart-i*xStag;const eP=interp(eL,0,enterDur,0,1,eIn);const xP=interp(xL,0,exitDur,0,1,eOut);const o=eP*(1-xP);const xE=interp(eL,0,enterDur,-DIST,0,eIn);const xX=interp(xL,0,exitDur,0,DIST,eOut);const x=xE+xX;el.style.opacity=String(o);el.style.transform="translateX("+x+"px)";});` },
  "per-word-crossfade": { dur:90, fs:72, fw:600, ls:"-0.03em", text:"", html:'<span class="wd"></span>',
    jsInit:`const fromText="Old message here",toText="New message now";const words=fromText.split(" ");const toWords=toText.split(" ");const n=Math.max(words.length,toWords.length);span.innerHTML=Array.from({length:n}).map((_,i)=>'<span class="wd" data-i="'+i+'"><span class="a">'+((words[i]||"")+" ")+'</span><span class="b">'+((toWords[i]||"")+" ")+'</span></span>').join(" ");const els=Array.from(span.querySelectorAll(".wd"));els.forEach(e=>{e.style.display="inline-block";e.style.position="relative";e.style.marginRight="0.25em";const a=e.querySelector(".a"),b=e.querySelector(".b");a.style.position="absolute";a.style.left="0";b.style.opacity="0";});const DUR=90;const STAG=6,seg=18;`,
    js:`els.forEach((el,i)=>{const t=frame-i*STAG;const a=el.querySelector(".a"),b=el.querySelector(".b");if(t<=0){a.style.opacity="1";b.style.opacity="0";return;}if(t>=seg){a.style.opacity="0";b.style.opacity="1";return;}const p=t/seg;a.style.opacity=String(1-p);b.style.opacity=String(p);});` },
  "staggered-fade-up": { dur:90, fs:72, fw:600, ls:"-0.03em", text:"Ship faster with remocn", html:'<span class="wd"></span>',
    jsInit:`const text=stage.dataset.text;const words=text.split(" ");span.innerHTML=words.map((w,i)=>'<span class="wd" data-i="'+i+'">'+w+'</span>').join(" ");const els=Array.from(span.querySelectorAll(".wd"));els.forEach(e=>e.style.marginRight="0.25em");const STAG=4,DIST=20;`,
    js:`els.forEach((el,i)=>{const local=frame-i*STAG;if(local<0){el.style.opacity="0";el.style.transform="translateY("+DIST+"px)";return;}const o=interp(local,0,12,0,1);const y=interp(local,0,12,DIST,0);el.style.opacity=String(o);el.style.transform="translateY("+y+"px)";});` },
  "mask-reveal-up": { dur:90, fs:72, fw:600, ls:"-0.03em", lh:1.1, ta:"center", text:"Designed to move.\nBuilt to focus.", html:'<span class="ln"></span>',
    jsInit:`const text=stage.dataset.text;const lines=text.split("\\n");span.style.textAlign="center";span.style.lineHeight="1.1";span.innerHTML=lines.map((l,i)=>'<span class="ln" data-i="'+i+'" style="display:block;transform-origin:50% 50%;">'+l+'</span>').join("");const els=Array.from(span.querySelectorAll(".ln"));const enterDur=23,exitDur=16,eStag=3,xStag=2,DIST=30;const eIn=cubicBezier(0.22,1,0.36,1);const eOut=cubicBezier(0.64,0,0.78,0);const enterEnd=enterDur+(lines.length-1)*eStag;const DUR=90;const exitStart=Math.max(enterEnd,DUR-exitDur-(lines.length-1)*xStag);`,
    js:`els.forEach((el,i)=>{const eL=frame-i*eStag;const xL=frame-exitStart-i*xStag;const eP=interp(eL,0,enterDur,0,1,eIn);const xP=interp(xL,0,exitDur,0,1,eOut);const o=eP*(1-xP);const yE=interp(eL,0,enterDur,DIST,0,eIn);const yX=interp(xL,0,exitDur,0,-22,eOut);const y=yE+yX;const bE=interp(eL,0,enterDur,6,0,eIn);const bX=interp(xL,0,exitDur,0,6,eOut);const b=bE+bX;el.style.opacity=String(o);el.style.transform="translateY("+y+"px)";el.style.filter="blur("+b+"px)";});` },
  "tracking-in": { dur:90, fs:96, fw:700, ls:"-0.03em", text:"tracking in", html:"tracking in",
    jsInit:`const DUR=90;const enterDur=22,exitDur=16;const exitStart=Math.max(enterDur,DUR-exitDur);const eIn=cubicBezier(0.22,1,0.36,1);const eOut=cubicBezier(0.64,0,0.78,0);`,
    js:`const enterP=interp(frame,0,enterDur,0,1,eIn);const exitP=interp(frame,exitStart,DUR,0,1,eOut);const o=enterP*(1-exitP);const tkE=interp(frame,0,enterDur,0.4,0,eIn);const tkX=interp(frame,exitStart,DUR,0,-0.3,eOut);const tk=tkE+tkX;span.style.opacity=String(o);span.style.letterSpacing=tk+"em";` },
  "inline-highlight": { dur:90, fs:48, fw:600, ls:"-0.03em", text:"", html:'<span class="b"></span>',
    jsInit:`const before="The ",highlight="quick",after=" brown fox";const DUR=90;const hl=before.length;const enterDur=Math.min(28,DUR*0.45);const perChar=enterDur/Math.max(1,highlight.length);span.innerHTML='<span>'+before+'</span><span class="hl" style="background:rgba(255,221,0,0.4);border-radius:3px;padding:0 2px;">'+highlight+'</span><span>'+after+'</span>';const hlEl=span.querySelector(".hl");`,
    js:`const shown=Math.round(frame/perChar);const txt=highlight.slice(0,shown);hlEl.textContent=txt;span.style.opacity=String(interp(frame,0,12,0,1));` },
  "strikethrough-replace": { dur:120, fs:72, fw:600, ls:"-0.03em", text:"", html:'<span class="b"></span>',
    jsInit:`const from="obsolete",to="shipped";const DUR=120;const mid=Math.round(DUR*0.5);span.innerHTML='<span id="a" style="position:relative;display:inline-block;">'+from+'<span id="strike" style="position:absolute;left:0;top:50%;width:0;height:2px;background:#171717;"></span></span><span id="b" style="display:inline-block;opacity:0;margin-left:0.3em;">'+to+'</span>';const aEl=document.querySelector("#a"),sEl=document.querySelector("#strike"),bEl=document.querySelector("#b");`,
    js:`if(frame<=mid){const p=frame/mid;aEl.style.opacity=String(interp(frame,0,12,0,1));sEl.style.width=(p*100)+"%";bEl.style.opacity="0";}else{const p=(frame-mid)/(DUR-mid);aEl.style.opacity=String(1-p);bEl.style.opacity=String(p);sEl.style.width="100%";}` },
};

for (const [id, spec] of Object.entries(specs)) {
  let out = wrapper(id, spec.dur, spec);
  if (spec.text) out = out.replace('data-text=""', `data-text="${spec.text}"`);
  const dir = path.join(REG, id, "src");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), out);
  console.log("wrote", id);
}
console.log("DONE", Object.keys(specs).length, "ports");
