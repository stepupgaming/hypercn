#!/usr/bin/env python
import argparse,json,re,subprocess,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
MANIFEST=Path('C:/Projects/remocn-upstream/transpile/ui-manifest.json')

def probe(path:Path):
 p=subprocess.run(['ffprobe','-v','error','-count_frames','-select_streams','v:0','-show_entries','stream=nb_read_frames,width,height,r_frame_rate','-of','json',str(path)],capture_output=True,text=True,check=True)
 s=json.loads(p.stdout)['streams'][0]
 return {'frames':int(s['nb_read_frames']),'width':int(s['width']),'height':int(s['height']),'fps':s['r_frame_rate']}

def ssim(pair_dir:Path):
 stats=pair_dir/'ui-ssim.log'
 if stats.exists(): stats.unlink()
 p=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i','reference.mp4','-i','candidate.mp4','-lavfi','ssim=stats_file=ui-ssim.log','-f','null','-'],cwd=pair_dir,capture_output=True,text=True)
 if p.returncode: raise RuntimeError(p.stderr[-2000:])
 m=re.findall(r'All:([0-9.]+)',p.stderr)
 if not m: raise RuntimeError('ffmpeg SSIM All value missing')
 values=[]
 for line in stats.read_text(errors='ignore').splitlines():
  x=re.search(r'All:([0-9.]+)',line)
  if x: values.append(float(x.group(1)))
 return {'all':float(m[-1]),'minFrame':min(values),'maxFrame':max(values),'samples':len(values)}

ap=argparse.ArgumentParser();ap.add_argument('--references-only',action='store_true');ap.add_argument('--ids',nargs='*');a=ap.parse_args()
manifest=json.loads(MANIFEST.read_text())
ids=a.ids or list(manifest)
rows=[]; failures=[]
for id in ids:
 m=manifest[id]; d=ROOT/'comparisons'/id; ref=d/'reference.mp4'; cand=d/'candidate.mp4'
 if not ref.exists(): failures.append(f'{id}: missing reference');continue
 rp=probe(ref)
 expected={'frames':m['durationInFrames'],'width':m['width'],'height':m['height'],'fps':f"{m['fps']}/1"}
 for k,v in expected.items():
  if rp[k]!=v: failures.append(f'{id}: reference {k} {rp[k]} != {v}')
 row={'id':id,'reference':rp}
 if not a.references_only:
  if not cand.exists(): failures.append(f'{id}: missing candidate');continue
  cp=probe(cand);row['candidate']=cp
  for k,v in expected.items():
   if cp[k]!=v: failures.append(f'{id}: candidate {k} {cp[k]} != {v}')
  score=ssim(d);row['ssim']=score
  if score['samples']!=m['durationInFrames']: failures.append(f"{id}: SSIM samples {score['samples']} != {m['durationInFrames']}")
  if score['all']<0.95: failures.append(f"{id}: SSIM {score['all']:.6f} < 0.95")
  print(f"{id:<26} ref={rp['frames']:<3} cand={cp['frames']:<3} SSIM={score['all']:.6f} min={score['minFrame']:.6f}")
 else: print(f"{id:<26} ref={rp['frames']:<3} {rp['width']}x{rp['height']}@{rp['fps']}")
 rows.append(row)
out=ROOT/'comparisons'/'remocn-ui-video-audit.json';out.write_text(json.dumps({'manifest':str(MANIFEST),'count':len(rows),'threshold':0.95,'failures':failures,'rows':rows},indent=2))
print(f'UI_VIDEO_AUDIT count={len(rows)} failures={len(failures)} report={out}')
if failures:
 for x in failures: print('FAIL',x,file=sys.stderr)
 sys.exit(1)
