const fs=require('fs');
const path=require('path');
const {chromium}=require('playwright');
const HYP='C:/Projects/hypercn';
const manifest=JSON.parse(fs.readFileSync('C:/Projects/remocn-upstream/transpile/ui-manifest.json','utf8'));
const exe='C:/Users/Steve/.cache/hyperframes/chrome/chrome-headless-shell/win64-152.0.7928.2/chrome-headless-shell-win64/chrome-headless-shell.exe';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:exe,args:['--use-gl=angle','--use-angle=d3d11']});
 let fail=0; const report=[];
 for(const [id,m] of Object.entries(manifest)){
  const row={id,samples:[]};
  for(const frame of [0,Math.floor(m.durationInFrames/2),m.durationInFrames-1]){
   const page=await browser.newPage({viewport:{width:m.width,height:m.height}}); const errors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   await page.goto('file:///'+path.join(HYP,'registry/components',id,'src/index.html').replace(/\\/g,'/')+'?frame='+frame,{waitUntil:'load'});
   await page.evaluate(()=>document.fonts.ready);
   const x=await page.evaluate(()=>{const fx=document.getElementById('fx'),stage=document.getElementById('stage');return {err:globalThis.__hfmLastErr||null,html:fx?.innerHTML.length||0,text:(fx?.innerText||'').trim().slice(0,100),children:fx?.childElementCount||0,stage:stage?{w:stage.getBoundingClientRect().width,h:stage.getBoundingClientRect().height}:null,fonts:document.fonts.status};});
   row.samples.push({frame,...x,errors});
   if(x.err||errors.length||!x.html||!x.children||!x.stage||x.stage.w!==m.width||x.stage.h!==m.height||x.fonts!=='loaded') fail++;
   await page.close();
  }
  report.push(row); console.log('UI_RUNTIME',id,row.samples.map(s=>`${s.frame}:${s.html}/${s.children}/${s.errors.length}`).join(' '));
 }
 await browser.close();
 fs.writeFileSync('F:/tmp/remocn-ui-runtime-audit.json',JSON.stringify(report,null,2));
 console.log(`UI_RUNTIME_DONE entries=${report.length} failures=${fail}`); if(fail)process.exitCode=1;
})();
