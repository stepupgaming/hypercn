from __future__ import annotations
import argparse, json, subprocess, sys
from pathlib import Path
import numpy as np

parser=argparse.ArgumentParser(description='Foreground-aware MP4 parity gate')
parser.add_argument('--output',type=Path,default=Path('content-aware-audit.json'))
parser.add_argument('--ids',nargs='*',default=[])
args=parser.parse_args()
ROOT=Path(__file__).resolve().parents[1]/'comparisons'
OUT=args.output
SELECTED=set(args.ids)
W,H=160,90

def load(path:Path):
 p=subprocess.run(['ffmpeg','-v','error','-i',str(path),'-vf',f'scale={W}:{H}','-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE)
 if p.returncode: raise RuntimeError(p.stderr.decode(errors='ignore'))
 return np.frombuffer(p.stdout,np.uint8).reshape(-1,H,W,3)

def masks(a):
 # Estimate each frame's background from four corner patches; mark color-distance foreground.
 patches=np.concatenate([a[:,:6,:6],a[:,:6,-6:],a[:,-6:,:6],a[:,-6:,-6:]],axis=1)
 bg=np.median(patches.reshape(len(a),-1,3),axis=1)
 dist=np.max(np.abs(a.astype(np.int16)-bg[:,None,None,:]),axis=3)
 fg=dist>14
 gray=(a.astype(np.float32)*np.array([0.299,0.587,0.114],dtype=np.float32)).sum(3)
 dx=np.abs(np.diff(gray,axis=2)); dy=np.abs(np.diff(gray,axis=1))
 edge=np.zeros_like(fg); edge[:,:,1:]|=dx>14; edge[:,1:,:]|=dy>14
 return fg,edge,gray.reshape(len(a),-1).std(1)

def dilate(m):
 out=m.copy()
 for dy in (-1,0,1):
  for dx in (-1,0,1):
   if dx==dy==0: continue
   ys=slice(max(0,dy),min(H,H+dy)); yt=slice(max(0,-dy),min(H,H-dy))
   xs=slice(max(0,dx),min(W,W+dx)); xt=slice(max(0,-dx),min(W,W-dx))
   out[:,yt,xt]|=m[:,ys,xs]
 return out

def quant(a,q,default=1.0): return float(np.quantile(a,q)) if len(a) else default
rows=[]
for d in sorted(ROOT.iterdir()):
 if SELECTED and d.name not in SELECTED: continue
 r=d/'reference.mp4'; c=d/'candidate.mp4'
 if not(r.exists() and c.exists()): continue
 R,C=load(r),load(c)
 if len(R)!=len(C): raise RuntimeError(f'{d.name} frame mismatch')
 rf,re,rs=masks(R); cf,ce,cs=masks(C)
 rfc=rf.sum((1,2)); cfc=cf.sum((1,2)); rec=re.sum((1,2)); cec=ce.sum((1,2))
 content=(rfc>40)|(rec>25)
 blank=content&(cs<0.7)&(cfc<20)&(cec<15)
 ratio=np.divide(cfc[content],rfc[content],out=np.ones(np.sum(content),dtype=float),where=rfc[content]>0)
 edgeratio=np.divide(cec[content],rec[content],out=np.ones(np.sum(content),dtype=float),where=rec[content]>0)
 # Spatial recall with 1-pixel tolerance.
 cfd=dilate(cf); ced=dilate(ce)
 fgrecall=np.divide((rf&cfd).sum((1,2))[content],rfc[content],out=np.ones(np.sum(content),dtype=float),where=rfc[content]>0)
 edgerecall=np.divide((re&ced).sum((1,2))[content],rec[content],out=np.ones(np.sum(content),dtype=float),where=rec[content]>0)
 # Foreground centroids, normalized to diagonal.
 ys,xs=np.indices((H,W)); both=content&(rfc>40)&(cfc>40)
 rcx=np.divide((rf*xs).sum((1,2)),rfc,out=np.zeros(len(R)),where=rfc>0); rcy=np.divide((rf*ys).sum((1,2)),rfc,out=np.zeros(len(R)),where=rfc>0)
 ccx=np.divide((cf*xs).sum((1,2)),cfc,out=np.zeros(len(R)),where=cfc>0); ccy=np.divide((cf*ys).sum((1,2)),cfc,out=np.zeros(len(R)),where=cfc>0)
 cd=np.sqrt((rcx[both]-ccx[both])**2+(rcy[both]-ccy[both])**2)/np.sqrt(W*W+H*H)
 row={
  'id':d.name,'frames':len(R),'content_frames':int(content.sum()),
  'blank_candidate_content_frames':int(blank.sum()),'blank_fraction':float(blank.sum()/max(1,content.sum())),
  'fg_ratio_p01':quant(ratio,.01),'fg_ratio_p05':quant(ratio,.05),'fg_ratio_median':quant(ratio,.5),
  'edge_ratio_p05':quant(edgeratio,.05),'fg_recall_p05':quant(fgrecall,.05),'fg_recall_median':quant(fgrecall,.5),
  'edge_recall_p05':quant(edgerecall,.05),'edge_recall_median':quant(edgerecall,.5),
  'centroid_distance_p95':quant(cd,.95,0.0),'centroid_distance_median':quant(cd,.5,0.0),
  'candidate_uniform_fraction':float(np.mean(cs<.7)),
 }
 # Suspicion score is diagnostic/ranking only, not a pass threshold.
 row['suspicion']=float(10*row['blank_fraction']+max(0,0.5-row['fg_ratio_p05'])+max(0,0.45-row['fg_recall_median'])+2*max(0,row['centroid_distance_p95']-.1))
 rows.append(row); print(d.name,round(row['suspicion'],3),flush=True)
OUT.write_text(json.dumps(rows,indent=2),encoding='utf-8')
print('\nTOP SUSPECTS')
for r in sorted(rows,key=lambda x:x['suspicion'],reverse=True)[:30]:
 print(r['id'],json.dumps({k:round(v,4) if isinstance(v,float) else v for k,v in r.items() if k not in ('id','frames','content_frames')},sort_keys=True))

# Hard gates calibrated against the real 195-pair corpus. These complement,
# rather than replace, full-frame MP4 SSIM. The old all-white A1 candidate had
# blank_fraction ~= 0.97 and foreground/edge ratios near zero.
failures=[]
for row in rows:
 reasons=[]
 if row['blank_fraction'] > 0.01: reasons.append(f"blank_fraction={row['blank_fraction']:.4f}>0.01")
 if row['fg_ratio_p05'] < 0.30: reasons.append(f"fg_ratio_p05={row['fg_ratio_p05']:.4f}<0.30")
 if row['edge_ratio_p05'] < 0.25: reasons.append(f"edge_ratio_p05={row['edge_ratio_p05']:.4f}<0.25")
 if row['centroid_distance_p95'] > 0.12: reasons.append(f"centroid_distance_p95={row['centroid_distance_p95']:.4f}>0.12")
 if reasons: failures.append((row['id'],reasons))

if failures:
 print('\nCONTENT_AWARE_FAIL')
 for component,reasons in failures: print(component, '; '.join(reasons))
 raise SystemExit(1)
print(f'\nCONTENT_AWARE_PASS count={len(rows)}')
