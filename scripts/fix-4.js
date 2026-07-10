// Rewrite the 4 broken typography ports faithfully to upstream Remotion logic.
const fs = require("fs");
const B64 = fs.readFileSync("tmp-geist-b64.txt", "utf8").trim();
const FACE = `    @font-face{font-family:"Geist";src:url("data:font/woff2;base64,${B64}") format("woff2");font-weight:100 900;font-style:normal;font-display:swap;}`;
const FPS = 30;

// ---- faithful Remotion helpers ----
const HEAD = `      function cubicBezier(x1,y1,x2,y2){
        const cx=3*x1,bx=3*(x2-x1)-cx,ax=1-cx-bx;
        const cy=3*y1,by=3*(y2-y1)-cy,ay=1-cy-by;
        const sx=t=>((ax*t+bx)*t+cx)*t, sy=t=>((ay*t+by)*t+cy)*t;
        const dx=t=>(3*ax*t+2*bx)*t+cx;
        function solve(x){let t=x;for(let i=0;i<8;i++){const xv=sx(t)-x;if(Math.abs(xv)<1e-6)return t;const d=dx(t);if(Math.abs(d)<1e-6)break;t-=xv/d;}let lo=0,hi=1;t=x;while(lo<hi){const xv=sx(t);if(Math.abs(xv-x)<1e-6)return t;if(x>xv)lo=t;else hi=t;t=(lo+hi)/2;}return t;}
        return x=>x<=0?0:x>=1?1:sy(solve(x));
      }
      // Remotion-interpolate (extends by default)
      function interp(x,a,b,c,d,ease){let t=(x-a)/(b-a);if(ease)t=ease(t);return c+(d-c)*t;}
      // clamped variant
      function ic(x,a,b,c,d,ease){let t=(x-a)/(b-a);if(t<0)t=0;if(t>1)t=1;if(ease)t=ease(t);return c+(d-c)*t;}
      function hx(h){h=h.replace('#','');return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];}
      function lerpHex(a,b,t){const pa=hx(a),pb=hx(b);return 'rgb('+Math.round(pa[0]+(pb[0]-pa[0])*t)+','+Math.round(pa[1]+(pb[1]-pa[1])*t)+','+Math.round(pa[2]+(pb[2]-pa[2])*t)+')';}
      // EXACT Remotion spring() (damped harmonic oscillator, frame-stepped)
      function spring(frame,fps,config){
        const damping=config.damping??10,mass=config.mass??1,stiffness=config.stiffness??100,overshootClamping=config.overshootClamping??false;
        const from=0,to=1;let fc=Math.max(0,frame);
        let anim={lastTimestamp:0,current:from,toValue:to,velocity:0,prevPosition:0};
        const uneven=fc%1;
        for(let f=0;f<=Math.floor(fc);f++){let ff=f;if(f===Math.floor(fc))ff=f+uneven;const now=(ff/fps)*1000;anim=advance(anim,now,{damping,mass,stiffness});}
        let inner=overshootClamping?(to>=from?Math.min(anim.current,to):Math.max(anim.current,to)):anim.current;
        return inner;
      }
      function advance(a,now,cfg){
        const {toValue,lastTimestamp,current,velocity}=a;
        const dt=Math.min(now-lastTimestamp,64);
        const c=cfg.damping,m=cfg.mass,k=cfg.stiffness;
        const v0=-velocity,x0=toValue-current;
        const zeta=c/(2*Math.sqrt(k*m)),omega0=Math.sqrt(k/m),omega1=omega0*Math.sqrt(1-zeta*zeta);
        const t=dt/1000,s1=Math.sin(omega1*t),c1=Math.cos(omega1*t);
        const env=Math.exp(-zeta*omega0*t);
        const uf1=env*(s1*((v0+zeta*omega0*x0)/omega1)+x0*c1);
        const uPos=toValue-uf1,uVel=zeta*omega0*uf1-env*(c1*(v0+zeta*omega0*x0)-omega1*x0*s1);
        const ce=Math.exp(-omega0*t),cp=toValue-ce*(x0+(v0+omega0*x0)*t),cV=ce*(v0*(t*omega0-1)+t*x0*omega0*omega0);
        return {toValue,prevPosition:current,lastTimestamp:now,current:zeta<1?uPos:cp,velocity:zeta<1?uVel:cV};
      }`;

function wrap(id, durSec, bodyHtml, style, script, dataText) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"/><title>${id}</title>
<style>
${FACE}
html,body{margin:0;padding:0;width:1280px;height:720px;overflow:hidden;background:#ffffff;--font-geist-sans:"Geist";}
#stage{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#ffffff;}
${style}
</style></head><body>
<div id="stage" data-composition-id="${id}" data-start="0" data-width="1280" data-height="720" data-duration="${durSec}" data-fps="30" data-text="${dataText||""}">
${bodyHtml}
</div>
<script>
${HEAD}
${script}
</script></body></html>`;
}

// ================= 1) per-word-crossfade =================
{
  const id="per-word-crossfade";
  const style=`#text{font-size:72px;font-weight:600;color:#171717;letter-spacing:-0.03em;font-family:"Geist",-apple-system,sans-serif;}
.row{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;}
.tx{font-size:72px;font-weight:600;color:#171717;letter-spacing:-0.03em;font-family:"Geist",-apple-system,sans-serif;}
.wd{display:inline-block;margin-right:0.25em;transform-origin:50% 55%;}`;
  const body=`<div class="row from"></div><div class="row to"></div>`;
  const script=`
const fromText="Old message here",toText="New message now.";
const fromWords=fromText.split(" "),toWords=toText.split(" ");
const enterDur=21,exitDur=15,enterStagger=2,exitStagger=1,overlapF=5,microDelayF=2;
const enterEasing=cubicBezier(0.16,1,0.3,1),exitEasing=cubicBezier(0.7,0,0.84,0);
const exitTotal=exitDur+(fromWords.length-1)*exitStagger;
const newStart=Math.max(0,exitTotal-overlapF+microDelayF);
const fromRow=document.querySelector(".from"),toRow=document.querySelector(".to");
fromRow.innerHTML='<span class="tx">'+fromWords.map(w=>'<span class="wd">'+w+'</span>').join('')+'</span>';
toRow.innerHTML='<span class="tx">'+toWords.map(w=>'<span class="wd">'+w+'</span>').join('')+'</span>';
const fromEls=fromRow.querySelectorAll(".wd"),toEls=toRow.querySelectorAll(".wd");
function renderAtFrame(frame){
  fromEls.forEach((el,i)=>{const local=frame-i*exitStagger;const op=ic(local,0,exitDur,1,0,exitEasing);const y=ic(local,0,exitDur,0,-6,exitEasing);el.style.opacity=String(op);el.style.transform='translateY('+y+'px)';});
  toEls.forEach((el,j)=>{const local=frame-newStart-j*enterStagger;const op=ic(local,0,enterDur,0,1,enterEasing);const y=ic(local,0,enterDur,8,0,enterEasing);el.style.opacity=String(op);el.style.transform='translateY('+y+'px)';});
}
window.__timelines=window.__timelines||{};
window.__timelines["${id}"]={paused:true,seek(t){renderAtFrame(Math.round(t*30));return this;},add(){return this;},to(){return this;},from(){return this;},fromTo(){return this;},set(){return this;},play(){return this;},pause(){return this;},progress(){return this;},time(){return this;},totalDuration(){return 3.000;}};
renderAtFrame(0);`;
  fs.writeFileSync(`registry/components/${id}/src/index.html`, wrap(id,"3.000",body,style,script,"Old message here"));
  console.log("wrote",id);
}

// ================= 2) tracking-in =================
{
  const id="tracking-in";
  const text="tracking in",startTracking=0.5,startBlur=12,fontSize=96,color="#171717",fontWeight=700;
  const style=`#text{font-size:${fontSize}px;font-weight:${fontWeight};color:${color};letter-spacing:-0.03em;font-family:"Geist",-apple-system,sans-serif;white-space:nowrap;}`;
  const body=`<span id="text">${text}</span>`;
  const script=`
const span=document.querySelector("#text");
function renderAtFrame(frame){
  const t=spring(frame,${FPS},{damping:18,stiffness:90});
  const letterSpacing=interp(t,0,1,${startTracking},-0.03);
  const blurAmount=t>=0.995?0:interp(t,0,1,${startBlur},0);
  const opacity=ic(frame,0,15,0,1);
  span.style.letterSpacing=letterSpacing+"em";
  span.style.filter='blur('+blurAmount+'px)';
  span.style.opacity=String(opacity);
}
window.__timelines=window.__timelines||{};
window.__timelines["${id}"]={paused:true,seek(t){renderAtFrame(Math.round(t*30));return this;},add(){return this;},to(){return this;},from(){return this;},fromTo(){return this;},set(){return this;},play(){return this;},pause(){return this;},progress(){return this;},time(){return this;},totalDuration(){return 3.000;}};
renderAtFrame(0);`;
  fs.writeFileSync(`registry/components/${id}/src/index.html`, wrap(id,"3.000",body,style,script,text));
  console.log("wrote",id);
}

// ================= 3) inline-highlight =================
{
  const id="inline-highlight";
  const before="The ",highlight="quick",after=" brown fox",baseColor="#171717",highlightColor="#ff5e3a",fontSize=72,fontWeight=600;
  const style=`#text{font-size:${fontSize}px;font-weight:${fontWeight};color:${baseColor};letter-spacing:-0.03em;font-family:"Geist",-apple-system,sans-serif;white-space:nowrap;}`;
  const body=`<span id="text"></span>`;
  const script=`
const span=document.querySelector("#text");
const before=${JSON.stringify(before)},highlight=${JSON.stringify(highlight)},after=${JSON.stringify(after)};
const baseColor=${JSON.stringify(baseColor)},highlightColor=${JSON.stringify(highlightColor)};
const DUR=90;
function renderAtFrame(frame){
  const progress=ic(frame,DUR*0.2,DUR*0.7,0,1);
  const color=lerpHex(baseColor,highlightColor,progress);
  span.innerHTML=before+'<span style="color:'+color+'">'+highlight+'</span>'+after;
}
window.__timelines=window.__timelines||{};
window.__timelines["${id}"]={paused:true,seek(t){renderAtFrame(Math.round(t*30));return this;},add(){return this;},to(){return this;},from(){return this;},fromTo(){return this;},set(){return this;},play(){return this;},pause(){return this;},progress(){return this;},time(){return this;},totalDuration(){return 3.000;}};
renderAtFrame(0);`;
  fs.writeFileSync(`registry/components/${id}/src/index.html`, wrap(id,"3.000",body,style,script,before+highlight+after));
  console.log("wrote",id);
}

// ================= 4) strikethrough-replace =================
{
  const id="strikethrough-replace";
  const from="obsolete",to="shipped",lineColor="#ff5e3a",fontSize=96,color="#171717",fontWeight=700;
  const style=`#text{font-size:${fontSize}px;font-weight:${fontWeight};color:${color};letter-spacing:-0.03em;font-family:"Geist",-apple-system,sans-serif;white-space:nowrap;}
.wrap{position:relative;display:inline-flex;align-items:center;justify-content:center;font-size:${fontSize}px;font-weight:${fontWeight};color:${color};letter-spacing:-0.03em;font-family:"Geist",-apple-system,sans-serif;white-space:nowrap;}
.from{position:absolute;left:0;top:0;}
.strike{position:absolute;left:0;top:50%;width:0;background:${lineColor};height:${Math.max(2,Math.round(fontSize*0.08))}px;transform:translateY(-50%);border-radius:2px;}`;
  const body=`<div class="wrap"><span class="from" id="a">${from}<span class="strike" id="strike"></span></span><span class="to" id="b">${to}</span></div>`;
  const script=`
const aEl=document.querySelector("#a"),bEl=document.querySelector("#b"),sEl=document.querySelector("#strike");
const DUR=120,strikeEnd=DUR*0.4,fadeStart=DUR*0.4,fadeEnd=DUR*0.6;
function renderAtFrame(frame){
  const linePct=ic(frame,0,strikeEnd,0,100);
  const fromOpacity=ic(frame,fadeStart,fadeEnd,1,0);
  const toOpacity=ic(frame,fadeStart,fadeEnd,0,1);
  const toY=ic(frame,fadeStart,fadeEnd,8,0);
  sEl.style.width=linePct+"%";
  aEl.style.opacity=String(fromOpacity);
  bEl.style.opacity=String(toOpacity);
  bEl.style.transform='translateY('+toY+'px)';
}
window.__timelines=window.__timelines||{};
window.__timelines["${id}"]={paused:true,seek(t){renderAtFrame(Math.round(t*30));return this;},add(){return this;},to(){return this;},from(){return this;},fromTo(){return this;},set(){return this;},play(){return this;},pause(){return this;},progress(){return this;},time(){return this;},totalDuration(){return 4.000;}};
renderAtFrame(0);`;
  fs.writeFileSync(`registry/components/${id}/src/index.html`, wrap(id,"4.000",body,style,script,from+" -> "+to));
  console.log("wrote",id);
}
console.log("DONE");
