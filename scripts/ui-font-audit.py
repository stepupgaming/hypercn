#!/usr/bin/env python
import base64,hashlib,json,re,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
UP=Path('C:/Projects/remocn-upstream')
manifest=json.loads((UP/'transpile'/'ui-manifest.json').read_text())
font=UP/'transpile'/'fontcache'/'Geist.woff2'
if not font.exists(): raise FileNotFoundError(font)
expected_sha=hashlib.sha256(font.read_bytes()).hexdigest()
fail=[];rows=[]
for id in manifest:
 p=ROOT/'registry'/'components'/id/'src'/'index.html';s=p.read_text(errors='strict')
 blocks=re.findall(r'@font-face\{([^}]*)\}',s)
 if len(blocks)!=1:fail.append(f'{id}: font-face count={len(blocks)}');continue
 b=blocks[0]
 def prop(k):
  m=re.search(fr'{re.escape(k)}:([^;]+)',b);return m.group(1).strip() if m else None
 fam=(prop('font-family') or '').strip('"\'');weight=prop('font-weight');style=prop('font-style')
 m=re.search(r'src:url\(data:font/woff2;base64,([^\)]+)\)\s*format\("woff2"\)',b)
 if not m:fail.append(f'{id}: embedded woff2 payload missing');continue
 raw=base64.b64decode(m.group(1));sha=hashlib.sha256(raw).hexdigest()
 row={'id':id,'family':fam,'weight':weight,'style':style,'sha256':sha,'bytes':len(raw)};rows.append(row)
 if fam!='Geist':fail.append(f'{id}: family={fam}')
 if weight!='100 900':fail.append(f'{id}: weight={weight}')
 if style!='normal':fail.append(f'{id}: style={style}')
 if sha!=expected_sha:fail.append(f'{id}: sha={sha} expected={expected_sha}')
report=ROOT/'comparisons'/'remocn-ui-font-audit.json';report.write_text(json.dumps({'expectedSha256':expected_sha,'count':len(rows),'failures':fail,'rows':rows},indent=2))
print(f'UI_FONT_AUDIT count={len(rows)} failures={len(fail)} sha256={expected_sha}')
for x in fail:print('FAIL',x,file=sys.stderr)
if fail:sys.exit(1)
