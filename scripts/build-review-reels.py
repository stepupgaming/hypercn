#!/usr/bin/env python
"""Build professional Remocn-vs-Hypercn review reels without covering source pixels.

The output preserves every source frame. Labels sit outside the two composition
panels. Tiny primitives may use an equal center crop on both engines; the zoom
factor is explicitly disclosed in the footer.
"""
from __future__ import annotations
import argparse,json,math,re,subprocess
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
UP=Path("C:/Projects/remocn-upstream")
CMP=ROOT/"comparisons"
OUT=Path("F:/tmp/hypercn-review-reels-v2")
CLIPS=OUT/"clips"
FPS=30
TARGET_SECONDS=58.0
MAX_DISCORD=10*1024*1024
FONT="C\\:/Windows/Fonts/arial.ttf"
FONT_BOLD="C\\:/Windows/Fonts/arialbd.ttf"

DETAIL_ZOOM={
 "spinner":6.0,
 "dropdown-menu-item":2.6,
 "tabs":2.15,
 "caret":5.0,
 "select-item":2.5,
 "command-menu-item":2.35,
 "skeleton-block":2.4,
}

TRANSITIONS={
 "trans-dither-dissolve","trans-focus-pull","trans-grain-dissolve",
 "trans-perlin-dissolve","trans-push-through","trans-ripple-zoom",
 "trans-smoke-dissolve","trans-swirl-dissolve","trans-warp-dissolve",
 "trans-wave-wipe","trans-whip-pan","trans-zoom-blur",
}

def run(args:list[str],capture=False,cwd:Path|None=None)->str:
 p=subprocess.run(args,cwd=cwd,text=True,stdout=subprocess.PIPE if capture else None,stderr=subprocess.PIPE if capture else None)
 if p.returncode:raise RuntimeError(f"command failed ({p.returncode}): {' '.join(args)}\n{p.stderr or ''}")
 return p.stdout if capture else ""

def probe(p:Path)->dict:
 raw=run(["ffprobe","-v","error","-count_frames","-select_streams","v:0","-show_entries","stream=nb_read_frames,width,height,r_frame_rate,codec_name:format=size","-of","json",str(p)],True)
 x=json.loads(raw);s=x["streams"][0]
 return {"frames":int(s["nb_read_frames"]),"width":int(s["width"]),"height":int(s["height"]),"fps":s["r_frame_rate"],"codec":s["codec_name"],"size":int(x["format"]["size"])}

def ssim(ref:Path,cand:Path)->float:
 p=subprocess.run(["ffmpeg","-hide_banner","-i",str(ref),"-i",str(cand),"-lavfi","ssim","-f","null","-"],text=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
 if p.returncode:raise RuntimeError(p.stderr[-4000:])
 m=re.findall(r"All:([0-9.]+)",p.stderr)
 if not m:raise RuntimeError(f"SSIM missing for {ref.parent.name}")
 return float(m[-1])

def category(id:str,ui:set[str])->str:
 if id.startswith("icon-"):return "icons"
 if id in TRANSITIONS:return "transitions"
 if id in ui:return "ui"
 return "components"

def inventory(only:list[str]|None)->list[dict]:
 registry=json.loads((ROOT/"registry/registry.json").read_text())
 ids=[x["name"] for x in registry["items"]]
 if only:
  missing=set(only)-set(ids)
  if missing:raise RuntimeError(f"unknown ids: {sorted(missing)}")
  ids=only
 ui=set(json.loads((UP/"transpile/ui-manifest.json").read_text()))
 entries=[]
 for index,id in enumerate(ids,1):
  ref=CMP/id/"reference.mp4";cand=CMP/id/"candidate.mp4"
  if not ref.exists() or not cand.exists():raise FileNotFoundError(id)
  rp,cp=probe(ref),probe(cand)
  if rp["frames"]!=cp["frames"]:raise RuntimeError(f"frame mismatch {id}: {rp['frames']} != {cp['frames']}")
  score=ssim(ref,cand)
  if score<.95:raise RuntimeError(f"SSIM failure {id}: {score:.6f}")
  entries.append({"id":id,"index":index,"category":category(id,ui),"reference":str(ref),"candidate":str(cand),"frames":rp["frames"],"width":rp["width"],"height":rp["height"],"ssim":score,"zoom":DETAIL_ZOOM.get(id,1.0)})
 return entries

def esc(s:str)->str:
 return s.replace("\\","\\\\").replace(":","\\:").replace("'","\\'").replace("%","\\%")

def panel_chain(input_index:int,label:str,zoom:float)->str:
 chain=f"[{input_index}:v]fps={FPS},setsar=1"
 if zoom>1:
  chain+=f",crop=iw/{zoom}:ih/{zoom}:(iw-iw/{zoom})/2:(ih-ih/{zoom})/2"
 chain+=",scale=872:490:force_original_aspect_ratio=decrease,pad=872:490:(ow-iw)/2:(oh-ih)/2:color=0x0f141d"
 return chain+f"[{label}]"

def render_clip(e:dict,total:int)->Path:
 CLIPS.mkdir(parents=True,exist_ok=True)
 dst=CLIPS/f"{e['index']:03d}_{e['id']}.mp4"
 title=esc(e["id"])
 dims=f"{e['width']}x{e['height']}  ·  {FPS} FPS  ·  {e['frames']} FRAMES  ·  SSIM {e['ssim']:.6f}"
 view="FULL FRAME" if e["zoom"]==1 else f"EQUAL DETAIL CROP  ·  {e['zoom']:.2f}x"
 vf=(
  panel_chain(0,"L",e["zoom"])+";"+panel_chain(1,"R",e["zoom"])+";"
  "color=c=0x080b11:s=1920x720:r=30[BASE];"
  "[BASE]drawbox=x=38:y=118:w=884:h=502:color=0x202838:t=2,"
  "drawbox=x=998:y=118:w=884:h=502:color=0x202838:t=2[B];"
  "[B][L]overlay=x=44:y=124[BL];[BL][R]overlay=x=1004:y=124[S];"
  f"[S]drawtext=fontfile='{FONT_BOLD}':text='{title}':fontcolor=white:fontsize=34:x=44:y=24,"
  f"drawtext=fontfile='{FONT}':text='{e['index']:03d} / {total:03d}':fontcolor=0x91a0b8:fontsize=18:x=w-text_w-44:y=34,"
  f"drawtext=fontfile='{FONT_BOLD}':text='REMOCN':fontcolor=0x9aa8bc:fontsize=17:x=44:y=88,"
  f"drawtext=fontfile='{FONT}':text='SOURCE':fontcolor=0x59677c:fontsize=13:x=132:y=91,"
  f"drawtext=fontfile='{FONT_BOLD}':text='HYPERCN':fontcolor=0x77e6b6:fontsize=17:x=1004:y=88,"
  f"drawtext=fontfile='{FONT}':text='PORT':fontcolor=0x477d69:fontsize=13:x=1105:y=91,"
  f"drawtext=fontfile='{FONT}':text='{esc(dims)}':fontcolor=0x8d9ab0:fontsize=16:x=44:y=660,"
  f"drawtext=fontfile='{FONT_BOLD}':text='{esc(view)}':fontcolor=0x77e6b6:fontsize=15:x=w-text_w-44:y=660[V]"
 )
 run(["ffmpeg","-y","-hide_banner","-loglevel","error","-i",e["reference"],"-i",e["candidate"],"-filter_complex",vf,"-map","[V]","-frames:v",str(e["frames"]),"-an","-c:v","h264_nvenc","-preset","p5","-tune","hq","-rc","vbr","-b:v","900k","-maxrate","1100k","-bufsize","2200k","-cq","23","-g","60","-keyint_min","60","-sc_threshold","0","-pix_fmt","yuv420p","-movflags","+faststart",str(dst)])
 if probe(dst)["frames"]!=e["frames"]:raise RuntimeError(f"clip frame mismatch {e['id']}")
 print("REVIEW_CLIP",e["index"],e["id"],f"ssim={e['ssim']:.6f}",f"zoom={e['zoom']}",flush=True)
 return dst

def partition(entries:list[dict])->list[list[dict]]:
 chunks=[]
 for cat in ("components","icons","transitions","ui"):
  cur=[];seconds=0.0
  for e in [x for x in entries if x["category"]==cat]:
   duration=e["frames"]/FPS
   if cur and seconds+duration>TARGET_SECONDS:chunks.append(cur);cur=[];seconds=0
   cur.append(e);seconds+=duration
  if cur:chunks.append(cur)
 return chunks

def concat(chunk:list[dict],part:int,total:int)->dict:
 cat=chunk[0]["category"];name=f"hypercn-{cat}-{part:02d}-of-{total:02d}.mp4";dst=OUT/name
 lst=OUT/(name+".txt")
 lines=[]
 for e in chunk:
  clip=CLIPS/f"{e['index']:03d}_{e['id']}.mp4"
  lines.append(f"file '{clip.as_posix()}'")
 lst.write_text("\n".join(lines)+"\n")
 run(["ffmpeg","-y","-hide_banner","-loglevel","error","-f","concat","-safe","0","-i",str(lst),"-c","copy","-movflags","+faststart",str(dst)])
 info=probe(dst);expected=sum(e["frames"] for e in chunk)
 if info["frames"]!=expected:raise RuntimeError(f"reel frame mismatch {name}")
 if info["size"]>=MAX_DISCORD:
  duration=expected/FPS;kbps=max(520,math.floor((8.7*1024*1024*8/duration)/1000)-32);tmp=dst.with_suffix(".recode.mp4")
  run(["ffmpeg","-y","-hide_banner","-loglevel","error","-i",str(dst),"-an","-c:v","h264_nvenc","-preset","p5","-tune","hq","-rc","vbr","-b:v",f"{kbps}k","-maxrate",f"{int(kbps*1.08)}k","-bufsize",f"{kbps*2}k","-cq","25","-g","60","-pix_fmt","yuv420p","-movflags","+faststart",str(tmp)]);tmp.replace(dst);info=probe(dst)
 if info["size"]>=MAX_DISCORD:raise RuntimeError(f"Discord size failure {name}: {info['size']}")
 return {"file":str(dst),"filename":name,"category":cat,"category_part":part,"category_total":total,"ids":[e["id"] for e in chunk],"frames":info["frames"],"size":info["size"],"width":info["width"],"height":info["height"]}

def main():
 ap=argparse.ArgumentParser();ap.add_argument("ids",nargs="*");ap.add_argument("--clips-only",action="store_true");args=ap.parse_args()
 OUT.mkdir(parents=True,exist_ok=True);entries=inventory(args.ids or None);total=len(entries)
 for e in entries:render_clip(e,total)
 reels=[]
 if not args.clips_only:
  chunks=partition(entries);totals={}
  for c in chunks:totals[c[0]["category"]]=totals.get(c[0]["category"],0)+1
  seen={}
  for c in chunks:
   cat=c[0]["category"];seen[cat]=seen.get(cat,0)+1;reels.append(concat(c,seen[cat],totals[cat]))
 manifest={"pair_count":total,"fps":FPS,"layout":"external labels; left Remocn source; right Hypercn port","source_pixels_unobstructed":True,"source_frames":sum(e["frames"] for e in entries),"reel_frames":sum(r["frames"] for r in reels) if reels else None,"detail_zoom":DETAIL_ZOOM,"entries":entries,"reels":reels}
 if reels and manifest["source_frames"]!=manifest["reel_frames"]:raise RuntimeError("aggregate frame coverage failure")
 (OUT/"manifest.json").write_text(json.dumps(manifest,indent=2))
 print("REVIEW_DONE",json.dumps({"pairs":total,"reels":len(reels),"frames":manifest["source_frames"]}))
if __name__=="__main__":main()
