#!/usr/bin/env python
import json,subprocess,sys,tempfile
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFont
ROOT=Path(__file__).resolve().parents[1];UP=Path('C:/Projects/remocn-upstream')
manifest=json.loads((UP/'transpile'/'ui-manifest.json').read_text())
rows=[];fail=[];thumb_rows=[]
def metrics(im,threshold=48):
 a=np.asarray(im.convert('RGB')).astype(np.float64);w=np.max(np.abs(a-255),axis=2);ink=w>threshold;ys,xs=np.where(ink)
 energy=float(w.sum());out={'ink':int(ink.sum()),'bbox':None,'centroid':None,'energy':energy,'weightedCentroid':None,'percentileBbox':None}
 if len(xs):out.update({'bbox':[int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1)],'centroid':[float(xs.mean()),float(ys.mean())]})
 if energy>0:
  ax=np.arange(w.shape[1]);ay=np.arange(w.shape[0]);wx=w.sum(axis=0);wy=w.sum(axis=1)
  def q(v,axis,p):return int(axis[np.searchsorted(np.cumsum(v),p*v.sum(),side='left')])
  out['weightedCentroid']=[float((wx*ax).sum()/energy),float((wy*ay).sum()/energy)]
  out['percentileBbox']=[q(wx,ax,.01),q(wy,ay,.01),q(wx,ax,.99),q(wy,ay,.99)]
 return out
def extract(video,frames,out):
 expr='+'.join(f'eq(n\\,{x})' for x in frames)
 cmd=['ffmpeg','-y','-hide_banner','-loglevel','error','-i',str(video),'-vf',f"select='{expr}'",'-vsync','0',str(out/'%02d.png')]
 subprocess.run(cmd,check=True)
 return [Image.open(out/f'{i+1:02d}.png').convert('RGB').copy() for i in range(len(frames))]
def thumb(im):
 canvas=Image.new('RGB',(240,135),'white');c=im.copy();c.thumbnail((240,135));canvas.paste(c,((240-c.width)//2,(135-c.height)//2));return canvas
with tempfile.TemporaryDirectory(prefix='hypercn-ui-content-') as td:
 td=Path(td)
 for id,m in manifest.items():
  frames=[0,m['durationInFrames']//2,m['durationInFrames']-1];d=ROOT/'comparisons'/id
  rd=td/(id+'-r');cd=td/(id+'-c');rd.mkdir();cd.mkdir()
  ris=extract(d/'reference.mp4',frames,rd);cis=extract(d/'candidate.mp4',frames,cd)
  samples=[]
  for f,ri,ci in zip(frames,ris,cis):
   rm,cm=metrics(ri),metrics(ci);rh,ch=metrics(ri,8),metrics(ci,8)
   ra=np.asarray(ri,dtype=np.int16);ca=np.asarray(ci,dtype=np.int16);union=(np.max(np.abs(ra-255),axis=2)>8)|(np.max(np.abs(ca-255),axis=2)>8);diff=np.mean(np.abs(ra-ca),axis=2);dv=diff[union]
   local={'visiblePixels':int(union.sum()),'maskedMae':float(dv.mean()) if len(dv) else 0.0,'p95':float(np.percentile(dv,95)) if len(dv) else 0.0,'p99':float(np.percentile(dv,99)) if len(dv) else 0.0,'max':float(dv.max()) if len(dv) else 0.0}
   samples.append({'frame':f,'reference':rm,'candidate':cm,'haloReference':rh,'haloCandidate':ch,'contentLocal':local})
   if local['maskedMae']>15:fail.append(f'{id}@{f}: content-local masked MAE {local["maskedMae"]:.3f} > 15')
  rdelta=float(np.mean(np.abs(np.asarray(ris[1],dtype=np.int16)-np.asarray(ris[0],dtype=np.int16))))
  cdelta=float(np.mean(np.abs(np.asarray(cis[1],dtype=np.int16)-np.asarray(cis[0],dtype=np.int16))))
  rows.append({'id':id,'frames':frames,'samples':samples,'referenceDelta':rdelta,'candidateDelta':cdelta})
  thumb_rows.append((id,[thumb(x) for x in ris+cis]))
report=ROOT/'comparisons'/'remocn-ui-content-audit.json';report.write_text(json.dumps({'count':len(rows),'failures':fail,'rows':rows},indent=2))
font=ImageFont.load_default()
for page in range((len(thumb_rows)+10)//11):
 subset=thumb_rows[page*11:(page+1)*11];sheet=Image.new('RGB',(1480,35+len(subset)*165),(235,235,235));dr=ImageDraw.Draw(sheet)
 dr.text((10,10),'REFERENCE: start / mid / final                    CANDIDATE: start / mid / final',fill='black',font=font)
 for r,(id,ims) in enumerate(subset):
  y=35+r*165;dr.text((5,y+2),id,fill='black',font=font)
  for j,im in enumerate(ims):sheet.paste(im,(40+j*240,y+20))
 sheet.save(ROOT/'comparisons'/f'remocn-ui-contact-sheet-{page+1}.jpg',quality=92)
print(f'UI_CONTENT_AUDIT count={len(rows)} failures={len(fail)} sheets={(len(thumb_rows)+10)//11}')
for x in fail:print('FAIL',x,file=sys.stderr)
if fail:sys.exit(1)
