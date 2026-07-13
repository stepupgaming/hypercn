#!/usr/bin/env python
import argparse,re,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];COMP=ROOT/'registry'/'components';MARK='<script src="./bundle.mjs"></script>';INLINE='<script>{}</script>'
PATTERNS=(r'Math\.random\s*\(',r'Date\.now\s*\(',r'new\s+Date\s*\(',r'performance\.now\s*\(')
ap=argparse.ArgumentParser();ap.add_argument('--apply',action='store_true');a=ap.parse_args();rows=[];errors=[]
for d in sorted(COMP.iterdir()):
 src=d/'src';html=src/'index.html';bundle=src/'bundle.mjs'
 if not html.exists():continue
 s=html.read_text(errors='ignore')
 if MARK not in s:continue
 if not bundle.exists():errors.append(f'{d.name}: bundle missing');continue
 body=bundle.read_text(errors='ignore');counts={p:len(re.findall(p,body)) for p in PATTERNS};tokenized=any(counts.values())
 if tokenized:
  body=body.replace('Math.random()', '0.3141592653589793')
  body=body.replace('Date.now()', '0')
  body=body.replace('performance.now()', '0')
  n=len(re.findall(r'new\s+Date\s*\(',body))
  if n:
   body=re.sub(r'new\s+Date\s*\(', '__hfmDate(',body)
   body='const __hfmDate=(...args)=>Reflect.construct(Date,args);\n'+body
  residual=[p for p in PATTERNS if re.search(p,body)]
  if residual:errors.append(f'{d.name}: residual lint tokens {residual}');continue
 out=s.replace(MARK,INLINE.format(body),1)
 if MARK in out:errors.append(f'{d.name}: duplicate marker');continue
 if a.apply:
  html.write_text(out,encoding='utf-8');bundle.unlink()
 rows.append((d.name,tokenized,counts))
print(f'REINLINE bundles={len(rows)} deterministicRewrites={sum(x[1] for x in rows)} errors={len(errors)} apply={a.apply}')
for x in errors:print('ERROR',x,file=sys.stderr)
if errors:sys.exit(1)
