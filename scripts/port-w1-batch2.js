// Wave 1, batch 2: port 8 DOM/transform remocn components to HyperFrames.
// Embeds scripts/hfm-runtime.js (faithful Remotion primitives) + Geist base64.
const fs = require("fs");
const path = require("path");
const RUNTIME = fs.readFileSync(path.join(__dirname, "hfm-runtime.js"), "utf8");
const GEIST = fs.readFileSync(path.join(__dirname, "..", "tmp-geist-b64.txt"), "utf8").trim();

const W = 1280, H = 720, FPS = 30;
const FONTSTACK = "'Geist','Geist Fallback',-apple-system,BlinkMacSystemFont,sans-serif";

// --- component logics, each renders frame f into #stage ---
function logoEnter(f) {
  const fps = FPS, speed = 1;
  const logos = [
    { bg: "#F0EEE6", mark: "claude" },
    { bg: "#0A0A0A", mark: "codex" },
    { bg: "#0A0A0A", mark: "cursor" },
    { bg: "#0A0A0A", mark: "grok" },
  ];
  const diameter = 118, overlap = 38, ringColor = "#fff", orientation = "horizontal", stagger = 7, mass = 0.8;
  const isVertical = orientation === "vertical";
  let html = "";
  logos.forEach(({ bg, mark }, i) => {
    const s = spring(fps, f * speed - i * stagger, { damping: 13, stiffness: 130, mass });
    const scale = interp(s, [0, 1], [0.5, 1]);
    const offset = interp(s, [0, 1], [22, 0]);
    const lead = i === 0 ? 0 : -overlap;
    const ml = isVertical ? 0 : lead, mt = isVertical ? lead : 0;
    const tr = isVertical ? `translateX(${offset}px) scale(${scale})` : `translateY(${offset}px) scale(${scale})`;
    html += `<div style="width:${diameter}px;height:${diameter}px;border-radius:50%;margin-left:${ml}px;margin-top:${mt}px;z-index:${logos.length - i};background:${bg};border:5px solid ${ringColor};box-shadow:0 20px 48px rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;opacity:${s};transform:${tr};"><div style="width:${diameter * 0.52}px;height:${diameter * 0.52}px;display:flex;">${MARKS[mark]}</div></div>`;
  });
  return `<div style="display:flex;flex-direction:${isVertical ? "column" : "row"};">${html}</div>`;
}

const MARKS = {
  claude: `<svg width="100%" height="100%" viewBox="0 0 256 257"><path fill="#D97757" d="m50.228 170.321 50.357-28.257.843-2.463-.843-1.361h-2.462l-8.426-.518-28.775-.778-24.952-1.037-24.175-1.296-6.092-1.297L0 125.796l.583-3.759 5.12-3.434 7.324.648 16.202 1.101 24.304 1.685 17.629 1.037 26.118 2.722h4.148l.583-1.685-1.426-1.037-1.101-1.037-25.147-17.045-27.22-18.017-14.258-10.37-7.713-5.25-3.888-4.925-1.685-10.758 7-7.713 9.397.649 2.398.648 9.527 7.323 20.35 15.75L94.817 91.9l3.889 3.24 1.555-1.102.195-.777-1.75-2.917-14.453-26.118-15.425-26.572-6.87-11.018-1.814-6.61c-.648-2.723-1.102-4.991-1.102-7.778l7.972-10.823L71.42 0 82.05 1.426l4.472 3.888 6.61 15.101 10.694 23.786 16.591 32.34 4.861 9.592 2.592 8.879.973 2.722h1.685v-1.556l1.36-18.211 2.528-22.36 2.463-28.776.843-8.1 4.018-9.722 7.971-5.25 6.222 2.981 5.12 7.324-.713 4.73-3.046 19.768-5.962 30.98-3.889 20.739h2.268l2.593-2.593 10.499-13.934 17.628-22.036 7.778-8.749 9.073-9.657 5.833-4.601h11.018l8.1 12.055-3.628 12.443-11.342 14.388-9.398 12.184-13.48 18.147-8.426 14.518.778 1.166 2.01-.194 30.46-6.481 16.462-2.982 19.637-3.37 8.88 4.148.971 4.213-3.5 8.62-20.998 5.184-24.628 4.926-36.682 8.685-.454.324.519.648 16.526 1.555 7.065.389h17.304l32.21 2.398 8.426 5.574 5.055 6.805-.843 5.184-12.962 6.611-17.498-4.148-40.83-9.721-14-3.5h-1.944v1.167l11.666 11.406 21.387 19.314 26.767 24.887 1.36 6.157-3.434 4.86-3.63-.518-23.526-17.693-9.073-7.972-20.545-17.304h-1.36v1.814l4.73 6.935 25.017 37.59 1.296 11.536-1.814 3.76-6.481 2.268-7.13-1.297-14.647-20.544-15.1-23.138-12.185-20.739-1.49.843-7.194 77.448-3.37 3.953-7.778 2.981-6.48-4.925-3.436-7.972 3.435-15.749 4.148-20.544 3.37-16.333 3.046-20.285 1.815-6.74-.13-.454-1.49.194-15.295 20.999-23.267 31.433-18.406 19.702-4.407 1.75-7.648-3.954.713-7.064 4.277-6.286 25.47-32.405 15.36-20.092 9.917-11.6-.065-1.686h-.583L44.07 198.125l-12.055 1.555-5.185-4.86.648-7.972 2.463-2.593 20.35-13.999Z"/></svg>`,
  codex: `<svg width="100%" height="100%" fill="#fff" fill-rule="evenodd" viewBox="0 0 24 24"><path clip-rule="evenodd" d="M8.086.457a6.105 6.105 0 013.046-.415c1.333.153 2.521.72 3.564 1.7a.117.117 0 00.107.029c1.408-.346 2.762-.224 4.061.366l.063.03.154.076c1.357.703 2.33 1.77 2.918 3.198.278.679.418 1.388.421 2.126a5.655 5.655 0 01-.18 1.631.167.167 0 00.04.155 5.982 5.982 0 011.578 2.891c.385 1.901-.01 3.615-1.183 5.14l-.182.22a6.063 6.063 0 01-2.934 1.851.162.162 0 00-.108.102c-.255.736-.511 1.364-.987 1.992-1.199 1.582-2.962 2.462-4.948 2.451-1.583-.008-2.986-.587-4.21-1.736a.145.145 0 00-.14-.032c-.518.167-1.04.191-1.604.185a5.924 5.924 0 01-2.595-.622 6.058 6.058 0 01-2.146-1.781c-.203-.269-.404-.522-.551-.821a7.74 7.74 0 01-.495-1.283 6.11 6.11 0 01-.017-3.064.166.166 0 00.008-.074.115.115 0 00-.037-.064 5.958 5.958 0 01-1.38-2.202 5.196 5.196 0 01-.333-1.589 6.915 6.915 0 01.188-2.132c.45-1.484 1.309-2.648 2.577-3.493.282-.188.55-.334.802-.438.286-.12.573-.22.861-.304a.129.129 0 00.087-.087A6.016 6.016 0 015.635 2.31C6.315 1.464 7.132.846 8.086.457zm-.804 7.85a.848.848 0 00-1.473.842l1.694 2.965-1.688 2.848a.849.849 0 001.46.864l1.94-3.272a.849.849 0 00.007-.854l-1.94-3.393zm5.446 6.24a.849.849 0 000 1.695h4.848a.849.849 0 000-1.696h-4.848z"/></svg>`,
  cursor: `<svg width="100%" height="100%" fill="#fff" viewBox="0 0 466.73 532.09"><path d="M457.43,125.94L244.42,2.96c-6.84-3.95-15.28-3.95-22.12,0L9.3,125.94c-5.75,3.32-9.3,9.46-9.3,16.11v247.99c0,6.65,3.55,12.79,9.3,16.11l213.01,122.98c6.84,3.95,15.28,3.95,22.12,0l213.01-122.98c5.75-3.32,9.3-9.46,9.3-16.11v-247.99c0-6.65-3.55-12.79-9.3-16.11h-.01ZM444.05,151.99l-205.63,356.16c-1.39,2.4-5.06,1.42-5.06-1.36v-233.21c0-4.66-2.49-8.97-6.53-11.31L24.87,145.67c-2.4-1.39-1.42-5.06,1.36-5.06h411.26c5.84,0,9.49,6.33,6.57,11.39h-.01Z"/></svg>`,
  grok: `<svg width="100%" height="100%" fill="none" viewBox="0 0 1024 1024"><path fill="#fff" d="M395.479 633.828L735.91 381.105C752.599 368.715 776.454 373.548 784.406 392.792C826.26 494.285 807.561 616.253 724.288 699.996C641.016 783.739 525.151 802.104 419.247 760.277L303.556 814.143C469.49 928.202 670.987 899.995 796.901 773.282C896.776 672.843 927.708 535.937 898.785 412.476L899.047 412.739C857.105 231.37 909.358 158.874 1016.4 10.6326C1018.93 7.11771 1021.47 3.60279 1024 0L883.144 141.651V141.212L395.392 633.916"/><path fill="#fff" d="M325.226 695.251C206.128 580.84 226.662 403.776 328.285 301.668C403.431 226.097 526.549 195.254 634.026 240.596L749.454 186.994C728.657 171.88 702.007 155.623 671.424 144.2C533.19 86.9942 367.693 115.465 255.323 228.382C147.234 337.081 113.244 504.215 171.613 646.833C215.216 753.423 143.739 828.818 71.7385 904.916C46.2237 931.893 20.6216 958.87 0 987.429L325.139 695.339"/></svg>`,
};

function fadeThrough(f) {
  f = f * 1;
  const exitDur = 8, enterDur = 13, overlapF = 1, microDelayF = 2;
  const newStart = Math.max(0, exitDur - overlapF + microDelayF);
  const exitEasing = bezier(0.4, 0, 1, 1);
  const enterEasing = bezier(0.2, 0, 0, 1);
  const fromOpacity = ic(f, [0, exitDur], [1, 0], { easing: exitEasing });
  const fromY = ic(f, [0, exitDur], [0, -4], { easing: exitEasing });
  const local = f - newStart;
  const toOpacity = ic(local, [0, enterDur], [0, 1], { easing: enterEasing });
  const toY = ic(local, [0, enterDur], [6, 0], { easing: enterEasing });
  const toScale = ic(local, [0, enterDur], [0.99, 1], { easing: enterEasing });
  const blurVal = ic(local, [0, enterDur], [2, 0], { easing: enterEasing });
  const st = `font-size:72px;font-weight:600;color:#171717;letter-spacing:-0.03em;font-family:${FONTSTACK};display:inline-block;transform-origin:50% 50%`;
  return `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;"><span style="${st};opacity:${fromOpacity};transform:translateY(${fromY}px)">Calm transitions.</span></div><div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;"><span style="${st};opacity:${toOpacity};transform:translateY(${toY}px) scale(${toScale});filter:blur(${blurVal}px)">Fade through content.</span></div>`;
}

function sharedAxisY(f) {
  f = f * 1;
  const fromWords = "Layered navigation.".split(" ");
  const toWords = "Hierarchy made clear.".split(" ");
  const enterDur = 5, exitDur = 4, enterStagger = 2, exitStagger = 2, microDelayF = 1;
  const exitTotal = exitDur + (fromWords.length - 1) * exitStagger;
  const newStart = Math.max(0, exitTotal + microDelayF);
  const st = `font-size:72px;font-weight:600;color:#171717;letter-spacing:-0.03em;font-family:${FONTSTACK}`;
  let fromHtml = "", toHtml = "";
  fromWords.forEach((word, i) => {
    const local = f - i * exitStagger;
    const opacity = ic(local, [0, exitDur], [1, 0], { easing: Easing.step1 });
    fromHtml += `<span style="display:inline-block;margin-right:0.25em;opacity:${opacity}">${word}</span>`;
  });
  toWords.forEach((word, j) => {
    const local = f - newStart - j * enterStagger;
    const opacity = ic(local, [0, enterDur], [0, 1], { easing: Easing.step1 });
    toHtml += `<span style="display:inline-block;margin-right:0.25em;opacity:${opacity}">${word}</span>`;
  });
  return `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;"><span style="${st}">${fromHtml}</span></div><div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;"><span style="${st}">${toHtml}</span></div>`;
}

function sharedAxisZ(f) {
  f = f * 1;
  const enterDur = 16, exitDur = 11, overlapF = 3, microDelayF = 1;
  const newStart = Math.max(0, exitDur - overlapF + microDelayF);
  const exitEasing = bezier(0.4, 0, 1, 1);
  const enterEasing = bezier(0.2, 0, 0, 1);
  const fromOpacity = ic(f, [0, exitDur], [1, 0], { easing: exitEasing });
  const fromScale = ic(f, [0, exitDur], [1, 1.06], { easing: exitEasing });
  const fromBlur = ic(f, [0, exitDur], [0, 1], { easing: exitEasing });
  const local = f - newStart;
  const toOpacity = ic(local, [0, enterDur], [0, 1], { easing: enterEasing });
  const toScale = ic(local, [0, enterDur], [0.9, 1], { easing: enterEasing });
  const toBlur = ic(local, [0, enterDur], [2, 0], { easing: enterEasing });
  const st = `font-size:72px;font-weight:600;color:#171717;letter-spacing:-0.03em;font-family:${FONTSTACK};display:inline-block;transform-origin:50% 50%`;
  return `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;"><span style="${st};opacity:${fromOpacity};transform:scale(${fromScale});filter:blur(${fromBlur}px)">Zooming between states.</span></div><div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;"><span style="${st};opacity:${toOpacity};transform:scale(${toScale});filter:blur(${toBlur}px)">Elevate and settle.</span></div>`;
}

function drift(f) {
  const durationInFrames = 90;
  const grow = 0.035;
  const scale = ic(f, [0, durationInFrames], [1, 1 + grow]);
  return `<div style="position:absolute;inset:0;background:#141318;color:#fff;font-family:${FONTSTACK};transform:scale(${scale})">Drift</div>`;
}

function shimmerSweep(f) {
  f = f * 1;
  const durationInFrames = 120;
  const position = ic(f, [0, durationInFrames * 0.8], [200, -100]);
  const st = `font-size:96px;font-weight:700;letter-spacing:-0.03em;font-family:${FONTSTACK};margin:0;line-height:1`;
  return `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:white;"><div style="position:relative;display:inline-block"><span style="${st};color:#3f3f46">Generating</span><span style="${st};position:absolute;inset:0;color:transparent;background-clip:text;-webkit-background-clip:text;background-image:linear-gradient(110deg,transparent 30%,#fafafa 50%,transparent 70%);background-size:200% 100%;background-position:${position}% 50%">Generating</span></div></div>`;
}

function spotlightCard(f) {
  f = f * 1;
  const cardWidth = 520, cardHeight = 320, glowSize = 600, glowOpacity = 0.08;
  const durationInFrames = 240;
  const t = (f / durationInFrames) * Math.PI * 2;
  const x = cardWidth / 2 + Math.sin(t) * (cardWidth * 0.42);
  const y = cardHeight / 2 + Math.sin(t * 2) * (cardHeight * 0.32);
  const cardOpacity = ic(Math.max(0, f - 1), [0, 12], [0, 1]);
  const surfaceGlow = `radial-gradient(${glowSize}px circle at ${x}px ${y}px, rgba(255,255,255,${glowOpacity}), transparent 40%)`;
  const borderGlow = `radial-gradient(${glowSize * 0.6}px circle at ${x}px ${y}px, rgba(255,255,255,0.35), transparent 40%)`;
  return `<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:${FONTSTACK};background:#ffffff"><div style="position:relative;width:${cardWidth}px;height:${cardHeight}px;border-radius:20px;padding:1px;background:${borderGlow};opacity:${cardOpacity}"><div style="position:relative;width:100%;height:100%;border-radius:19px;background:#0a0a0a;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,0.5)"><div style="position:absolute;inset:0;background:${surfaceGlow};pointer-events:none"></div><div style="position:relative;padding:36px;display:flex;flex-direction:column;gap:12px;height:100%;justify-content:flex-end"><div style="font-size:28px;font-weight:700;letter-spacing:-0.02em;color:#fafafa">Spotlight Card</div><div style="font-size:16px;line-height:1.5;color:#71717a;max-width:360px">Soft radial light follows the cursor, picking out the microborder.</div></div></div></div></div>`;
}

function focusPull(f) {
  // standalone full-progress sweep 0..1 mapping to entering presentation
  const p = ic(f, [0, 114], [0, 1]);
  const child = `<div style="font-size:96px;font-weight:700;color:#fff;letter-spacing:-0.03em;font-family:${FONTSTACK};background:#111;width:100%;height:100%;display:flex;align-items:center;justify-content:center">Focus</div>`;
  const opacity = ic(p, [0.32, 0.52], [0, 1]);
  const scale = ic(p, [0.35, 1], [0.97, 1], { easing: Easing.out(Easing.cubic) });
  const blur = ic(p, [0.35, 0.9], [16, 0], { easing: Easing.out(Easing.quad) });
  const bright = ic(p, [0.4, 0.85], [1.25, 1]);
  return `<div style="position:absolute;inset:0;opacity:${opacity};transform:scale(${scale});filter:blur(${blur}px) brightness(${bright})">${child}</div>`;
}

const COMPS = {
  "logo-enter": { dur: 90, fn: logoEnter },
  "fade-through": { dur: 90, fn: fadeThrough },
  "shared-axis-y": { dur: 90, fn: sharedAxisY },
  "shared-axis-z": { dur: 90, fn: sharedAxisZ },
  "drift": { dur: 90, fn: drift },
  "shimmer-sweep": { dur: 120, fn: shimmerSweep },
  "spotlight-card": { dur: 240, fn: spotlightCard },
  "focus-pull": { dur: 114, fn: focusPull },
};

const tpl = (id, dur, fnSrc) => `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
@font-face{font-family:'Geist';src:url(data:font/woff2;base64,${GEIST}) format('woff2');font-weight:100 900;font-display:block}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${W}px;height:${H}px;overflow:hidden;background:#000}
#stage{width:${W}px;height:${H}px;position:relative;display:flex;align-items:center;justify-content:center}
</style></head><body>
<div id="stage" data-composition-id="${id}" data-start="0" data-width="${W}" data-height="${H}" data-duration="${dur/30}" data-fps="${FPS}" data-text="">
<div id="fx"></div>
</div>
<script>
${RUNTIME}
const {Easing,bezier,interp,ic,hx,lerpHex,spring}=HFM;
const FPS=30, W=1280, H=720;
const FONTSTACK=${JSON.stringify(FONTSTACK)};
const MARKS=${JSON.stringify(MARKS)};
function render(f){ document.getElementById('fx').innerHTML = (${fnSrc})(f); }
render(0);
window.__timelines = window.__timelines || {};
window.__timelines["${id}"] = { paused:true, seek(t){ render(Math.round(t*${FPS})); return this; }, add(){return this;}, to(){return this;}, from(){return this;}, fromTo(){return this;}, set(){return this;}, play(){return this;}, pause(){return this;}, progress(){return this;}, time(){return this;}, totalDuration(){return ${dur/30};} };
</script>
</body></html>`;

const selected = new Set(process.argv.slice(2));
for (const [id, { dur, fn }] of Object.entries(COMPS)) {
  if (selected.size > 0 && !selected.has(id)) continue;
  const dir = path.join(__dirname, "..", "registry", "components", id, "src");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), tpl(id, dur, fn.toString()));
  console.log("wrote", id);
}
