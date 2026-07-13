#!/usr/bin/env python
"""Build one 1920x1080 animated sheet containing all 100 Hypercn icons."""
from __future__ import annotations
import json,subprocess
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont

ROOT=Path(__file__).resolve().parents[1]
CMP=ROOT/"comparisons"
OUT=Path("F:/tmp/hypercn-review-reels-v2/hypercn-all-icons-sheet.mp4")
W,H,FPS,FRAMES=1920,1080,30,90
COLS,ROWS=10,10
MARGIN_X,TOP=42,126
CELL_W=(W-MARGIN_X*2)//COLS
CELL_H=(H-TOP-42)//ROWS
FONT_PATH="C:/Windows/Fonts/arial.ttf"
FONT_BOLD="C:/Windows/Fonts/arialbd.ttf"
font=ImageFont.truetype(FONT_PATH,12)
font_title=ImageFont.truetype(FONT_BOLD,34)
font_sub=ImageFont.truetype(FONT_PATH,16)

def run(a,capture=False):
 p=subprocess.run(a,text=True,stdout=subprocess.PIPE if capture else None,stderr=subprocess.PIPE if capture else None)
 if p.returncode:raise RuntimeError(p.stderr or "command failed")
 return p.stdout if capture else ""

def decode(path:Path)->np.ndarray:
 raw=subprocess.check_output(["ffmpeg","-hide_banner","-loglevel","error","-i",str(path),"-vf",f"fps={FPS},scale=56:56:flags=lanczos","-frames:v",str(FRAMES),"-f","rawvideo","-pix_fmt","rgb24","-"])
 a=np.frombuffer(raw,dtype=np.uint8)
 expected=FRAMES*56*56*3
 if a.size!=expected:raise RuntimeError(f"decode frame mismatch {path}: {a.size} != {expected}")
 return a.reshape(FRAMES,56,56,3).copy()

def main():
 ids=sorted(p.name for p in CMP.iterdir() if p.is_dir() and p.name.startswith("icon-") and (p/"candidate.mp4").exists())
 if len(ids)!=100:raise RuntimeError(f"expected 100 icons, got {len(ids)}")
 OUT.parent.mkdir(parents=True,exist_ok=True)
 videos=[]
 for n,id in enumerate(ids,1):
  videos.append(decode(CMP/id/"candidate.mp4"));print("ICON_DECODE",n,100,id,flush=True)
 enc=subprocess.Popen(["ffmpeg","-y","-hide_banner","-loglevel","error","-f","rawvideo","-pix_fmt","rgb24","-s",f"{W}x{H}","-r",str(FPS),"-i","-","-an","-c:v","h264_nvenc","-preset","p5","-tune","hq","-rc","vbr","-b:v","2600k","-maxrate","3200k","-bufsize","6400k","-pix_fmt","yuv420p","-movflags","+faststart",str(OUT)],stdin=subprocess.PIPE)
 for frame in range(FRAMES):
  im=Image.new("RGB",(W,H),(8,11,17));d=ImageDraw.Draw(im)
  d.text((42,34),"100 ANIMATED ICONS",font=font_title,fill=(245,248,252))
  d.text((42,82),"Every Hypercn icon · one synchronized 3-second animation cycle",font=font_sub,fill=(137,151,173))
  d.rounded_rectangle((1640,38,1878,90),radius=18,fill=(17,27,28),outline=(65,116,97),width=1)
  d.text((1680,55),f"FRAME {frame+1:02d} / {FRAMES}",font=font_sub,fill=(119,230,182))
  for i,id in enumerate(ids):
   row,col=divmod(i,COLS);x=MARGIN_X+col*CELL_W;y=TOP+row*CELL_H
   d.rounded_rectangle((x+4,y+3,x+CELL_W-8,y+CELL_H-7),radius=12,fill=(15,20,29),outline=(31,40,55),width=1)
   icon=Image.fromarray(videos[i][frame],"RGB")
   im.paste(icon,(x+14,y+(CELL_H-7-56)//2))
   label=id.removeprefix("icon-")
   maxw=CELL_W-80
   while d.textbbox((0,0),label,font=font)[2]>maxw and len(label)>5:label=label[:-2]+"…"
   d.text((x+78,y+CELL_H//2-8),label,font=font,fill=(178,188,205))
  enc.stdin.write(np.asarray(im,dtype=np.uint8).tobytes())
 enc.stdin.close();code=enc.wait()
 if code:raise RuntimeError(f"encoder exit {code}")
 meta=json.loads(run(["ffprobe","-v","error","-count_frames","-select_streams","v:0","-show_entries","stream=nb_read_frames,width,height,r_frame_rate","-of","json",str(OUT)],True))["streams"][0]
 if int(meta["nb_read_frames"])!=FRAMES or int(meta["width"])!=W or int(meta["height"])!=H:raise RuntimeError(meta)
 print("ICON_SHEET_DONE",OUT,meta)
if __name__=="__main__":main()
