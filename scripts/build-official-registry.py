#!/usr/bin/env python
"""Generate an official HyperFrames registry from the 239 evidence-backed ports.
Dry-run is the default. --apply writes registry/blocks and registry/registry.json.
"""
import argparse,json,re,shutil,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
COMP=ROOT/'registry'/'components'; BLOCKS=ROOT/'registry'/'blocks'; EVIDENCE=ROOT/'comparisons'
UPSTREAM=Path('C:/Projects/remocn-upstream')
ui_manifest=json.loads((UPSTREAM/'transpile'/'ui-manifest.json').read_text())
ui_registry=json.loads((UPSTREAM/'registry'/'remocn-ui'/'registry.json').read_text())
ui_desc={x['name']:x.get('description','') for x in ui_registry['items'] if x.get('type')=='registry:component'}

def human(id): return ' '.join(x.capitalize() for x in id.split('-'))
def attrs(html):
 root=re.search(r'<[^>]+data-composition-id="([^"]+)"[^>]*>',html)
 if not root:return None
 tag=root.group(0)
 def val(name):
  m=re.search(fr'data-{name}="([^"]+)"',tag);return m.group(1) if m else None
 return {'id':val('composition-id'),'start':val('start'),'width':val('width'),'height':val('height'),'duration':val('duration'),'fps':val('fps')}

ap=argparse.ArgumentParser();ap.add_argument('--apply',action='store_true');ap.add_argument('--remove-legacy',action='store_true');a=ap.parse_args()
ids=sorted(d.name for d in EVIDENCE.iterdir() if d.is_dir() and (d/'reference.mp4').exists())
errors=[];rows=[]
for id in ids:
 src=COMP/id/'src'/'index.html'
 if not src.exists():errors.append(f'{id}: source index missing');continue
 html=src.read_text(errors='ignore');meta=attrs(html)
 if not meta:errors.append(f'{id}: composition root missing');continue
 if meta['id']!=id:errors.append(f"{id}: root id={meta['id']}")
 if meta['start']!='0':errors.append(f"{id}: data-start={meta['start']!r}, expected '0'")
 try:
  width,height=int(meta['width']),int(meta['height']);duration=float(meta['duration']);fps=float(meta['fps'])
 except Exception:errors.append(f'{id}: invalid root metadata {meta}');continue
 old={}
 oldp=COMP/id/'registry-item.json'
 if oldp.exists():
  try:old=json.loads(oldp.read_text())
  except Exception:pass
 title=old.get('title') or human(id)
 description=ui_desc.get(id) or old.get('description') or f'Frame-accurate HyperFrames port of the Remocn {title} composition.'
 external='<script src="./bundle.mjs"></script>' in html
 bundle=COMP/id/'src'/'bundle.mjs'
 if external and not bundle.exists():errors.append(f'{id}: external bundle missing');continue
 files=[{'path':'index.html','target':f'compositions/{id}/index.html','type':'hyperframes:composition'}]
 if external:files.append({'path':'bundle.mjs','target':f'compositions/{id}/bundle.mjs','type':'hyperframes:asset'})
 item={
  '$schema':'https://hyperframes.heygen.com/schema/registry-item.json','name':id,'type':'hyperframes:block','title':title,
  'description':description,'tags':['remocn','ui' if id in ui_manifest else 'motion','parity-verified'],
  'author':'Remocn / Hypercn','authorUrl':'https://github.com/Remocn/remocn','license':'MIT','minCliVersion':'0.7.55',
  'dimensions':{'width':width,'height':height},'duration':duration,
  'files':files
 }
 rows.append((id,item,src,bundle if external else None))
if len(ids)!=239:errors.append(f'evidence allowlist count={len(ids)}, expected 239')
if len(rows)!=239:errors.append(f'valid item count={len(rows)}, expected 239')
print(f'OFFICIAL_REGISTRY_PREFLIGHT evidence={len(ids)} valid={len(rows)} errors={len(errors)} apply={a.apply}')
for e in errors:print('ERROR',e)
if errors:sys.exit(1)
if a.apply:
 BLOCKS.mkdir(parents=True,exist_ok=True)
 for id,item,src,bundle in rows:
  d=BLOCKS/id
  if d.exists():shutil.rmtree(d)
  d.mkdir(parents=True);shutil.copy2(src,d/'index.html')
  if bundle:shutil.copy2(bundle,d/'bundle.mjs')
  (d/'registry-item.json').write_text(json.dumps(item,indent=2)+'\n')
 registry={'$schema':'https://hyperframes.heygen.com/schema/registry.json','name':'hypercn','homepage':'https://github.com/stepupgaming/hypercn','items':[{'name':id,'type':'hyperframes:block'} for id,_,_,_ in rows]}
 (ROOT/'registry'/'registry.json').write_text(json.dumps(registry,indent=2)+'\n')
 if a.remove_legacy:
  for id,_,_,_ in rows: shutil.rmtree(COMP/id)
 print(f'OFFICIAL_REGISTRY_WRITTEN items={len(rows)} removeLegacy={a.remove_legacy}')
