#!/usr/bin/env python
import argparse,hashlib,json,sys
from pathlib import Path
ap=argparse.ArgumentParser();ap.add_argument('--project',default='F:/tmp/hypercn-cleanroom');ap.add_argument('--result',default='F:/tmp/hypercn-cleanroom-add-all.json');a=ap.parse_args()
ROOT=Path(__file__).resolve().parents[1];REG=ROOT/'registry';PROJ=Path(a.project);result=json.loads(Path(a.result).read_text());manifest=json.loads((REG/'registry.json').read_text());fail=[];rows=[]
expected_ids=[x['name'] for x in manifest['items']];installed=result.get('installed',[])
if not result.get('ok'):fail.append('CLI result ok=false')
if len(installed)!=239 or len(set(installed))!=239 or set(installed)!=set(expected_ids):fail.append(f'installed IDs total={len(installed)} unique={len(set(installed))} missing={sorted(set(expected_ids)-set(installed))} extra={sorted(set(installed)-set(expected_ids))}')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for id in expected_ids:
 d=REG/'blocks'/id;item=json.loads((d/'registry-item.json').read_text())
 for f in item['files']:
  src=d/f['path'];dst=PROJ/f['target'];raw=dst.read_bytes() if dst.exists() else b''
  expected_bytes=src.read_bytes()
  if f['type']=='hyperframes:composition':expected_bytes=f'<!-- hyperframes-registry-item: {id} -->\n'.encode()+expected_bytes
  ok=dst.exists() and raw==expected_bytes
  rows.append({'id':id,'source':str(src),'target':str(dst),'sourceBytes':src.stat().st_size,'installedBytes':len(raw),'sourceSha256':sha(src),'match':ok})
  if not ok:fail.append(f'{id}: installed file mismatch {f["target"]}')
report={'cliOk':result.get('ok'),'installedIds':len(installed),'uniqueIds':len(set(installed)),'expectedIds':len(expected_ids),'verifiedFiles':len(rows),'failures':fail,'rows':rows};(ROOT/'comparisons'/'official-clean-install-audit.json').write_text(json.dumps(report,indent=2))
print(f'OFFICIAL_CLEAN_INSTALL ids={len(installed)} unique={len(set(installed))} files={len(rows)} failures={len(fail)}')
for x in fail:print('FAIL',x,file=sys.stderr)
if fail:sys.exit(1)
