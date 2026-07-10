// Wave 1, batch 1: port 6 DOM/transform remocn components to HyperFrames.
// Embeds scripts/hfm-runtime.js (faithful Remotion primitives) + Geist base64.
const fs = require("fs");
const RUNTIME = fs.readFileSync("scripts/hfm-runtime.js", "utf8");
const B64 = fs.readFileSync("tmp-geist-b64.txt", "utf8").trim();
const FACE = `@font-face{font-family:"Geist";src:url("data:font/woff2;base64,${B64}") format("woff2");font-weight:100 900;font-style:normal;font-display:swap;}`;

function wrap(id, durSec, bodyHtml, style, script, dataText) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"/><title>${id}</title>
<style>
${FACE}
html,body{margin:0;padding:0;width:1280px;height:720px;overflow:hidden;background:#ffffff;--font-geist-sans:"Geist";}
#stage{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#ffffff;}
${style}
</style></head><body>
<div id="stage" data-composition-id="${id}" data-start="0" data-width="1280" data-height="720" data-duration="${durSec}" data-fps="30" data-text="${dataText || ""}">
${bodyHtml}
</div>
<script>
const {Easing,bezier,interp,ic,hx,lerpHex,spring}=HFM;
${RUNTIME.replace(/^const HFM[\s\S]*?\}\)\(\);/m, "")}
${script}
</script></body></html>`;
}

// ---------- confetti ----------
{
  const id = "confetti";
  const style = `.pc{position:absolute;border-radius:2px;}`;
  const body = `<div id="fx"></div>`;
  const script = `
const fx=document.getElementById("fx");
const COLORS=["#1d9bf0","#ff5da2","#ffd23f","#22c55e","#a855f7","#ff7a45"];
function mulberry32(seed){let a=seed>>>0;return()=>{a=(a+0x6d2b79f5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
function makeParticles(count,seed,colors){const rand=mulberry32(seed);const pal=colors.length?colors:COLORS;const out=[];for(let i=0;i<count;i++){const ang=rand()*Math.PI*2,sp=0.35+0.65*rand();out.push({angle:ang,speed:sp,color:pal[Math.floor(rand()*pal.length)],size:0.7+0.6*rand(),rot0:rand()*Math.PI*2,spin:(rand()-0.5)*0.6,drift:(rand()-0.5)*2});}return out;}
function opacity(tt,life){if(tt<0||tt>life)return 0;const fi=ic(tt,0,4,0,1),fo=ic(tt,life*0.7,life,1,0);return Math.min(fi,fo);}
const particleCount=120,seed=7,ox=1280*0.5,oy=720*0.5,lifetime=90,power=17,gravity=0.45,size=13,sc=720/720;
const P=makeParticles(particleCount,seed,COLORS);
function renderAtFrame(frame){
  const tt=frame; if(tt<0||tt>lifetime){fx.innerHTML="";return;}
  let h="";
  for(let i=0;i<P.length;i++){const p=P[i];const op=opacity(tt,lifetime);if(op<=0)continue;
    const vx=Math.cos(p.angle)*p.speed*power+p.drift, vy=Math.sin(p.angle)*p.speed*power;
    const x=ox+vx*tt*sc, y=oy+(vy*tt+0.5*gravity*tt*tt)*sc, rot=p.rot0+p.spin*tt, fl=Math.cos(p.rot0+p.spin*tt*1.6), w=size*p.size*sc;
    h+='<div class="pc" style="left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+(w*0.62)+'px;background:'+p.color+';opacity:'+op+';transform:translate(-50%,-50%) rotate('+rot+'rad) scaleX('+fl+');"></div>';}
  fx.innerHTML=h;
}
window.__timelines=window.__timelines||{};
window.__timelines["${id}"]={paused:true,seek(t){renderAtFrame(Math.round(t*30));return this;},add(){return this;},to(){return this;},from(){return this;},fromTo(){return this;},set(){return this;},play(){return this;},pause(){return this;},progress(){return this;},time(){return this;},totalDuration(){return 3.0;}};
renderAtFrame(0);`;
  fs.writeFileSync(`registry/components/${id}/src/index.html`, wrap(id, "3.0", body, style, script, "confetti"));
  console.log("wrote", id);
}

// ---------- spring-scale-in ----------
{
  const id = "spring-scale-in";
  const text = "Fast. Crisp. Fluid.", fontSize = 72, color = "#171717", fontWeight = 600;
  const style = `#t{font-size:${fontSize}px;font-weight:${fontWeight};color:${color};letter-spacing:-0.03em;font-family:"Geist",-apple-system,sans-serif;white-space:nowrap;}
.wd{display:inline-block;margin-right:0.25em;transform-origin:50% 50%;}`;
  const body = `<span id="t"></span>`;
  const script = `
const span=document.getElementById("t");
const text=${JSON.stringify(text)};
const words=text.split(" "); const wordDur=11; const easing=Easing.bezier(0.34,1.56,0.64,1);
span.innerHTML=words.map(w=>'<span class="wd">'+w+'</span>').join("");
const els=span.querySelectorAll(".wd");
function renderAtFrame(frame){
  els.forEach((el,i)=>{const local=frame-i*3;const op=ic(local,0,wordDur,0,1,easing);const sc=ic(local,0,wordDur,0.7,1,easing);el.style.opacity=op;el.style.transform="scale("+sc+")";});
}
window.__timelines=window.__timelines||{};
window.__timelines["${id}"]={paused:true,seek(t){renderAtFrame(Math.round(t*30));return this;},add(){return this;},to(){return this;},from(){return this;},fromTo(){return this;},set(){return this;},play(){return this;},pause(){return this;},progress(){return this;},time(){return this;},totalDuration(){return 2.0;}};
renderAtFrame(0);`;
  fs.writeFileSync(`registry/components/${id}/src/index.html`, wrap(id, "2.0", body, style, script, text));
  console.log("wrote", id);
}

// ---------- value-swap ----------
{
  const id = "value-swap";
  const values = ["Instant", "Smooth", "Reliable"], at = [30, 60], duration = 10, distance = 12, direction = "up";
  const style = `#t{font-size:72px;font-weight:600;color:#171717;letter-spacing:-0.03em;font-family:"Geist",-apple-system,sans-serif;position:relative;display:inline-block;}
.v{position:absolute;left:0;top:0;white-space:nowrap;}`;
  const body = `<span id="t"></span>`;
  const script = `
const span=document.getElementById("t");
const values=${JSON.stringify(values)},ats=${JSON.stringify(at)},duration=10,distance=12,direction="up";
const d=direction==="down"?-distance:distance;const count=Math.min(values.length,ats.length+1);const rendered=values.slice(0,count);
const sizer=rendered.reduce((a,b)=>b.length>a.length?b:a,"");
span.innerHTML='<span style="visibility:hidden">'+sizer+'</span>'+rendered.map(v=>'<span class="v">'+v+'</span>').join("");
const els=span.querySelectorAll(".v");
const swapP=(start)=>ic(frame,start,start+duration,0,1,Easing.inOut(Easing.cubic));
function renderAtFrame(frame){
  els.forEach((el,i)=>{const pIn=i>0?swapP(ats[i-1]):1;const pOut=i<count-1?swapP(ats[i]):0;const op=pIn*(1-pOut);if(op<=0.001){el.style.opacity=0;return;}const y=(1-pIn)*d+pOut*-d;el.style.opacity=op;el.style.transform="translateY("+y+"px)";});
}
window.__timelines=window.__timelines||{};
window.__timelines["${id}"]={paused:true,seek(t){renderAtFrame(Math.round(t*30));return this;},add(){return this;},to(){return this;},from(){return this;},fromTo(){return this;},set(){return this;},play(){return this;},pause(){return this;},progress(){return this;},time(){return this;},totalDuration(){return 3.333;}};
renderAtFrame(0);`;
  fs.writeFileSync(`registry/components/${id}/src/index.html`, wrap(id, "3.333", body, style, script, values.join("/")));
  console.log("wrote", id);
}

// ---------- short-slide-down ----------
{
  const id = "short-slide-down";
  const text = "Build from above.", fontSize = 72, color = "#171717", fontWeight = 600;
  const style = `#t{position:relative;font-size:${fontSize}px;font-weight:${fontWeight};color:${color};letter-spacing:-0.03em;font-family:"Geist",-apple-system,sans-serif;white-space:nowrap;}
.w{position:absolute;left:50%;top:50%;white-space:nowrap;backface-visibility:hidden;}`;
  const body = `<div id="t"></div>`;
  const script = `
const box=document.getElementById("t");
const text=${JSON.stringify(text)};const words=text.split(" ");const n=words.length;
const lineGap=12,rowHeight=${fontSize},firstDur=11,pushDur=15,entryScale=0.992,entryBlur=2.4,reflowBlur=0.7,firstWordY=-14;const easing=Easing.bezier(0.2,0.8,0.2,1);
const positionsAt=[];for(let k=1;k<=n;k++){const total=rowHeight*k+lineGap*(k-1);const start=-total/2+rowHeight/2;const ys=[];for(let j=0;j<k;j++)ys.push(start+j*(rowHeight+lineGap));positionsAt.push(ys);}
box.innerHTML=words.map(w=>'<span class="w">'+w+'</span>').join("");const els=box.querySelectorAll(".w");
function renderAtFrame(frame){
  els.forEach((el,j)=>{const entryStart=j===0?0:firstDur+(j-1)*pushDur;const entryEnd=entryStart+(j===0?firstDur:pushDur);const targetY=positionsAt[j][j];const yFrom=j===0?firstWordY:targetY-28;let y=targetY,opacity=1,scale=1,blur=0;
    if(frame<entryStart){opacity=0;y=yFrom;scale=entryScale;blur=entryBlur;}
    else if(frame<=entryEnd){y=ic(frame,entryStart,entryEnd,yFrom,targetY,easing);opacity=ic(frame,entryStart,entryEnd,0,1,easing);scale=ic(frame,entryStart,entryEnd,entryScale,1,easing);blur=ic(frame,entryStart,entryEnd,entryBlur,0,easing);}
    else{for(let w=j+1;w<n;w++){const ps=firstDur+(w-1)*pushDur,pe=ps+pushDur;const fromY=positionsAt[w-1][j],toY=positionsAt[w][j];
      if(frame>=pe){y=toY;}else if(frame>=ps){y=ic(frame,ps,pe,fromY,toY,easing);blur=ic(frame,ps,(ps+pe)/2,pe,0,reflowBlur,0);break;}else{y=fromY;break;}}}
    el.style.transform="translate(-50%,-50%) translate3d(0px,"+y+"px,0) scale("+scale+")";el.style.filter="blur("+blur+"px)";el.style.opacity=opacity;});
}
window.__timelines=window.__timelines||{};
window.__timelines["${id}"]={paused:true,seek(t){renderAtFrame(Math.round(t*30));return this;},add(){return this;},to(){return this;},from(){return this;},fromTo(){return this;},set(){return this;},play(){return this;},pause(){return this;},progress(){return this;},time(){return this;},totalDuration(){return 2.0;}};
renderAtFrame(0);`;
  fs.writeFileSync(`registry/components/${id}/src/index.html`, wrap(id, "2.0", body, style, script, text));
  console.log("wrote", id);
}

// ---------- marker-highlight ----------
{
  const id = "marker-highlight";
  const before = "Made for ", highlight = "builders", after = ".", markerColor = "#facc15", baseColor = "#171717", highlightedTextColor = "#171717", fontSize = 72, fontWeight = 600;
  const style = `#t{font-size:${fontSize}px;font-weight:${fontWeight};color:${baseColor};letter-spacing:-0.03em;font-family:"Geist",-apple-system,sans-serif;}
.hl{position:relative;display:inline-block;}
.mk{position:absolute;inset:0 -0.1em;background:${markerColor};transform-origin:left center;z-index:0;}
.ht{position:relative;z-index:1;color:${highlightedTextColor};}`;
  const body = `<span id="t"></span>`;
  const script = `
const span=document.getElementById("t");
const before=${JSON.stringify(before)},highlight=${JSON.stringify(highlight)},after=${JSON.stringify(after)},markerColor=${JSON.stringify(markerColor)},baseColor=${JSON.stringify(baseColor)},highlightedTextColor=${JSON.stringify(highlightedTextColor)};
span.innerHTML=before+'<span class="hl"><span class="mk" id="mk"></span><span class="ht">'+highlight+'</span></span>'+after;
const mk=document.getElementById("mk");
function renderAtFrame(frame){
  const s=spring(frame-15,30,{damping:14});
  const tc=lerpHex(baseColor,highlightedTextColor,ic(s,0.5,0.8,0,1));
  mk.style.transform="scaleX("+s+")";
  span.querySelector(".ht").style.color=tc;
}
window.__timelines=window.__timelines||{};
window.__timelines["${id}"]={paused:true,seek(t){renderAtFrame(Math.round(t*30));return this;},add(){return this;},to(){return this;},from(){return this;},fromTo(){return this;},set(){return this;},play(){return this;},pause(){return this;},progress(){return this;},time(){return this;},totalDuration(){return 3.0;}};
renderAtFrame(0);`;
  fs.writeFileSync(`registry/components/${id}/src/index.html`, wrap(id, "3.0", body, style, script, before + highlight + after));
  console.log("wrote", id);
}

console.log("BATCH1 DONE");
