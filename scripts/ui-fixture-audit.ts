import fs from 'node:fs';
import path from 'node:path';
const ROOT='C:/Projects/hypercn', UP='C:/Projects/remocn-upstream';
const manifest=JSON.parse(fs.readFileSync(path.join(UP,'transpile/ui-manifest.json'),'utf8'));
const {examples}=await import(path.join(UP,'components/docs/examples/index.tsx'));
const {blockExamples}=await import(path.join(UP,'components/docs/examples/blocks/index.tsx'));
const exampleMap=new Map(Object.entries(examples).map(([id,x]:any)=>[id,{id,...x}]));
const blockMap=new Map(Object.entries(blockExamples).map(([id,x]:any)=>[id,{id,...x}]));
const failures:string[]=[];const rows:any[]=[];
function findControls(x:any,seen=new Set<any>()):any{
 if(!x||typeof x!=='object'||seen.has(x))return null;seen.add(x);
 if(x.controls&&typeof x.controls==='object')return x;
 for(const v of Object.values(x)){const hit=findControls(v,seen);if(hit)return hit;}
 return null;
}
for(const [id,m] of Object.entries<any>(manifest)){
 const source=path.join(UP,m.source);if(!fs.existsSync(source)){failures.push(`${id}: source missing ${m.source}`);continue;}
 const mod=await import(source);if(!(m.exportName in mod))failures.push(`${id}: export ${m.exportName} missing`);
 if(m.kind==='official-example'){
  const x:any=exampleMap.get(m.referenceComposition);if(!x)failures.push(`${id}: example registry missing ${m.referenceComposition}`);
  else if(x.durationInFrames!==m.durationInFrames||x.width!==m.width||x.height!==m.height)failures.push(`${id}: example metadata mismatch`);
 }else if(m.kind==='official-block'){
  const x:any=blockMap.get(m.referenceComposition);if(!x)failures.push(`${id}: block registry missing ${m.referenceComposition}`);
  else if(x.durationInFrames!==m.durationInFrames||x.width!==m.width||x.height!==m.height)failures.push(`${id}: block metadata mismatch`);
 }else if(id!=='field'){
  const cfgPath=path.join(UP,'registry/remocn-ui',id,'config.ts');const cfg=await import(cfgPath);
  const obj:any=findControls(cfg);
  if(!obj){failures.push(`${id}: controls array missing in config`);}
  else{
   const defaults=Object.fromEntries(Object.entries<any>(obj.controls).filter(([,c])=>'default' in c).map(([key,c])=>[key,c.default]));
   if(JSON.stringify(defaults)!==JSON.stringify(m.props))failures.push(`${id}: config defaults mismatch manifest`);
  }
 }
 const html=fs.readFileSync(path.join(ROOT,'registry/components',id,'src/index.html'),'utf8');
 const hit=html.match(/const FPS=\d+,ID=("(?:[^"\\]|\\.)*"),props=(\{.*?\}),cfg=\{/s);
 if(!hit)failures.push(`${id}: serialized props prelude missing`);
 else{
  const candidateProps=JSON.parse(hit[2]);if(JSON.stringify(candidateProps)!==JSON.stringify(m.props||{}))failures.push(`${id}: candidate props mismatch manifest`);
 }
 rows.push({id,kind:m.kind,source:m.source,exportName:m.exportName,referenceComposition:m.referenceComposition,props:m.props||{}});
}
const report={pinnedCommit:'33d2fe89183f9301673924768756baa2b9f78aeb',count:rows.length,failures,rows};
fs.writeFileSync(path.join(ROOT,'comparisons/remocn-ui-fixture-audit.json'),JSON.stringify(report,null,2));
console.log(`UI_FIXTURE_AUDIT count=${rows.length} failures=${failures.length}`);for(const x of failures)console.error('FAIL',x);if(failures.length)process.exit(1);
