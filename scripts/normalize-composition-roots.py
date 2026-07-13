#!/usr/bin/env python
import argparse,re,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
COMP=ROOT/'registry'/'components'; EVIDENCE=ROOT/'comparisons'
ap=argparse.ArgumentParser();ap.add_argument('--apply',action='store_true');a=ap.parse_args()
ids=sorted(d.name for d in EVIDENCE.iterdir() if d.is_dir() and (d/'reference.mp4').exists())
changed=[];errors=[];ok=[]
for id in ids:
 p=COMP/id/'src'/'index.html'
 if not p.exists():errors.append(f'{id}: missing {p}');continue
 s=p.read_text(errors='strict')
 roots=list(re.finditer(r'<[^>]+data-composition-id="([^"]+)"[^>]*>',s))
 if len(roots)!=1:errors.append(f'{id}: composition root count={len(roots)}');continue
 root=roots[0].group(0)
 if roots[0].group(1)!=id:errors.append(f'{id}: root id={roots[0].group(1)}');continue
 starts=re.findall(r'\bdata-start="([^"]+)"',root)
 if starts:
  if starts!=['0']:errors.append(f'{id}: data-start values={starts}')
  else:ok.append(id)
  continue
 newroot=re.sub(r'(data-composition-id="[^"]+")',r'\1 data-start="0"',root,count=1)
 ns=s[:roots[0].start()]+newroot+s[roots[0].end():]
 if a.apply:p.write_text(ns)
 changed.append(id)
print(f'ROOT_NORMALIZE total={len(ids)} already={len(ok)} changed={len(changed)} errors={len(errors)} apply={a.apply}')
for e in errors:print('ERROR',e)
if errors:sys.exit(1)
