#!/usr/bin/env python
import json,re,sys
from pathlib import Path
from jsonschema import Draft202012Validator,FormatChecker
ROOT=Path(__file__).resolve().parents[1];REG=ROOT/'registry';SC=ROOT/'schemas'
reg=json.loads((REG/'registry.json').read_text());rv=Draft202012Validator(json.loads((SC/'registry.json').read_text()),format_checker=FormatChecker());iv=Draft202012Validator(json.loads((SC/'registry-item.json').read_text()),format_checker=FormatChecker())
fail=[];rows=[]
for e in rv.iter_errors(reg):fail.append('registry.json: '+e.message)
names=[x['name'] for x in reg.get('items',[])]
if len(names)!=len(set(names)) or len(names)!=239:fail.append(f'registry item names total={len(names)} unique={len(set(names))}')
files=0;external=0;standalone=0
for entry in reg.get('items',[]):
 id=entry['name'];d=REG/'blocks'/id;p=d/'registry-item.json'
 if not p.exists():fail.append(f'{id}: registry-item missing');continue
 item=json.loads(p.read_text())
 for e in iv.iter_errors(item):fail.append(f'{id}: {e.message}')
 if item.get('name')!=id or item.get('type')!='hyperframes:block':fail.append(f'{id}: identity/type mismatch')
 for f in item.get('files',[]):
  files+=1;src=d/f['path']
  if not src.exists():fail.append(f'{id}: referenced file missing {f["path"]}')
  if '..' in Path(f['target']).parts or Path(f['target']).is_absolute():fail.append(f'{id}: unsafe target {f["target"]}')
 html=(d/'index.html').read_text(errors='ignore');has='<script src="./bundle.mjs"></script>' in html
 if has:
  external+=1
  if not (d/'bundle.mjs').exists() or len(item['files'])!=2:fail.append(f'{id}: external bundle contract mismatch')
 else:
  standalone+=1
  if (d/'bundle.mjs').exists() or len(item['files'])!=1:fail.append(f'{id}: standalone bundle contract mismatch')
 m=re.search(r'<[^>]+data-composition-id="([^"]+)"[^>]*>',html)
 if not m or m.group(1)!=id or 'data-start="0"' not in m.group(0):fail.append(f'{id}: invalid composition root')
 rows.append({'id':id,'fileCount':len(item.get('files',[])),'externalBundle':has})
report={'schemaSource':str(SC),'items':len(rows),'files':files,'externalBundles':external,'standalone':standalone,'failures':fail,'rows':rows}
report_dir=ROOT/'comparisons';report_dir.mkdir(parents=True,exist_ok=True);(report_dir/'official-registry-audit.json').write_text(json.dumps(report,indent=2))
print(f'OFFICIAL_REGISTRY_AUDIT items={len(rows)} files={files} external={external} standalone={standalone} failures={len(fail)}')
for x in fail:print('FAIL',x,file=sys.stderr)
if fail:sys.exit(1)
