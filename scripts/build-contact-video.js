// Build a single "contact review" video: for each component, reference (left)
// vs candidate (right) side-by-side, labeled, concatenated with an intro card.
const fs = require("fs");
const cp = require("child_process");
const HYP = "C:/Projects/hypercn";
const CMP = `${HYP}/comparisons`;

const ORDER = [
  // typography batch
  "soft-blur-in","per-character-rise","bottom-up-letters","top-down-letters",
  "micro-scale-fade","scale-down-fade","blur-out-up","focus-blur-resolve",
  "line-by-line-slide","per-word-crossfade","staggered-fade-up","mask-reveal-up",
  "tracking-in","inline-highlight","strikethrough-replace",
  // Wave 1 DOM / transform batch 1
  "confetti","spring-scale-in","value-swap","short-slide-down","marker-highlight",
  // Wave 1 DOM / transform batch 2
  "logo-enter","fade-through","shared-axis-y","shared-axis-z","drift",
  "shimmer-sweep","spotlight-card","focus-pull"
];

// 1) ensure a TTF for drawtext labels
const TTF = `${HYP}/assets/label.ttf`;
if (!fs.existsSync(TTF)) {
  console.log("downloading label font...");
  cp.execSync(`curl -sL "https://raw.githubusercontent.com/googlefonts/roboto/main/src/hinted/Roboto-Regular.ttf" -o "${TTF}"`, {cwd:HYP});
}
const haveFont = fs.existsSync(TTF) && fs.statSync(TTF).size > 1000;
console.log("label font:", haveFont ? "present" : "MISSING (labels skipped)");
// ffmpeg filter parser chokes on ':' in paths -> escape as '\:'
const FF = TTF.replace(/:/g, "\\:");

function sh(cmd){ cp.execSync(cmd, {cwd:HYP, stdio:"inherit"}); }

// 2) intro card: 3s, explains left/right
const intro = `${CMP}/_intro.mp4`;
if (haveFont) {
  sh(`ffmpeg -y -hide_banner -loglevel error -f lavfi -i color=c=white:s=2560x720:d=3 -vf "drawtext=fontfile='${FF}':text='HyperFrames port review':fontcolor=black:fontsize=72:x=(w-tw)/2:y=240,drawtext=fontfile='${FF}':text='LEFT = Remotion reference    RIGHT = HyperFrames candidate':fontcolor=black:fontsize=40:x=(w-tw)/2:y=360" -pix_fmt yuv420p "${intro}"`);
} else {
  sh(`ffmpeg -y -hide_banner -loglevel error -f lavfi -i color=c=white:s=2560x720:d=3 -pix_fmt yuv420p "${intro}"`);
}

// 3) per-component side-by-side segments
const segs = [intro];
for (const id of ORDER) {
  const ref = `${CMP}/${id}/reference.mp4`;
  const cand = `${CMP}/${id}/candidate.mp4`;
  if (!fs.existsSync(ref) || !fs.existsSync(cand)) { console.log("SKIP (missing):", id); continue; }
  const seg = `${CMP}/_seg-${id}.mp4`;
  let vf;
  if (haveFont) {
    vf = `[0:v][1:v]hstack=inputs=2[v];[v]drawtext=fontfile='${FF}':text='${id}':fontcolor=black:fontsize=44:box=1:boxcolor=white@0.85:boxborderw=12:x=24:y=24[vout]`;
  } else {
    vf = `[0:v][1:v]hstack=inputs=2[vout]`;
  }
  sh(`ffmpeg -y -hide_banner -loglevel error -i "${ref}" -i "${cand}" -filter_complex "${vf}" -map "[vout]" -pix_fmt yuv420p "${seg}"`);
  segs.push(seg);
  console.log("built segment:", id);
}

// 4) concat
const list = `${CMP}/_concat.txt`;
fs.writeFileSync(list, segs.map(s => `file '${s.replace(/'/g,"'\\''")}'`).join("\n"));
const out = `${CMP}/contact-review.mp4`;
sh(`ffmpeg -y -hide_banner -loglevel error -f concat -safe 0 -i "${list}" -c copy "${out}"`);
console.log("WROTE", out);

// cleanup temp segs/intro/list (keep out)
segs.forEach(s => { if (s.startsWith(`${CMP}/_`)) try{fs.unlinkSync(s);}catch(e){} });
try{fs.unlinkSync(list);}catch(e){}
console.log("done");
