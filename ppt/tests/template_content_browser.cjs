// Optional personal template files stay outside the repository and never enter the report.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
(async()=>{
 if(!process.env.AUDIT_HWP){console.log('SKIP set AUDIT_HWP to the manuscript to compare across Make templates');return;}
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true}),temp=fs.mkdtempSync(path.join(os.tmpdir(),'prom-content-audit-')),reports=[];
 try{
  const page=await browser.newPage({viewport:{width:1550,height:1050},acceptDownloads:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://accounts.google.com/**',r=>r.abort());
  await page.goto((process.env.PROM_BASE||'http://127.0.0.1:8765/')+'make/');await page.waitForFunction(()=>window.PromMake?.get('builtin-dawn')&&window.MakeDawnCover);
  const allBuiltins=()=>['builtin-dawn','builtin-spirit-word','builtin-sunday','builtin-sunday-worship'].every(id=>window.PromMake?.get(id));
  if(!await page.evaluate(allBuiltins)){await page.reload();await page.waitForFunction(allBuiltins);}
  for(const filename of JSON.parse(process.env.AUDIT_TEMPLATES||'[]')){
   const name=JSON.parse(fs.readFileSync(filename,'utf8').replace(/^\uFEFF/,'')).name;
   await page.locator('.tabs button[data-tab="templates"]').click();await page.locator('#tplList input[type="file"]').setInputFiles(filename);await page.waitForFunction(name=>Array.from(document.querySelector('#makeTemplate').options).some(o=>o.textContent===name),name);
  }
  await page.locator('.tabs button[data-tab="make"]').click();await page.locator('#makeScript').setInputFiles(process.env.AUDIT_HWP);
  const choices=await page.locator('#makeTemplate option').evaluateAll(es=>es.map(e=>({id:e.value,name:e.textContent})));
  assert.equal(choices.length,5+JSON.parse(process.env.AUDIT_TEMPLATES||'[]').length,'all built-ins, default design and supplied personal templates must be tested');
  for(const choice of choices){
   await page.selectOption('#makeTemplate',choice.id);
   const fingerprint=async id=>page.evaluate(async id=>{const r=PromMake.get(id);return r?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(r))))).join(','):null;},id),beforeTemplate=await fingerprint(choice.id);
   if(await page.locator('#makeSpiritReveal').isVisible())await page.locator('#makeSpiritReveal').uncheck();
   await page.click('#makeRun');await page.waitForFunction(()=>!document.getElementById('makeRun').disabled);assert.equal(await page.locator('#makeDownload').isDisabled(),false,choice.name+': '+await page.locator('#makeStatus').textContent());
   const data=await page.evaluate(async()=>{
    const p=CaptionWorkspace.snapshot(),r=p.generationTemplate,spirit=r?.id==='builtin-spirit-word'||r?.options?.sourceMode==='spirit',N=CaptionCore.normalize;
    const expected=spirit?N(p.lines.join('')):CaptionContentRules.automatic(p).blocks.map(b=>N(b.chars.map(c=>c.ch).join(''))).join('');
    const selected=p.slides.map((s,i)=>({s,l:p.links[i]})).filter(({s,l})=>s.bodyIndex!=null&&l?.status==='exact'&&l.reason!=='spirit-final-repeat');
    const body=s=>(s.shapes[s.bodyIndex]?.paragraphs||[]).map(p=>p.runs.map(r=>r.text||'').join('')).join('\n'),actual=selected.map(({s})=>N(CaptionBuilder.plain(body(s)))).join('');
    const header=p.lines.findIndex(s=>/^\s*[<〈\[【]/.test(s)&&/새벽\s*잠언/.test(s)),proverbs=N(p.lines.slice(header+1).join(''));
    const actualProverbs=selected.filter(({s})=>s.editor?.layout==='proverb').map(({s})=>N(CaptionBuilder.plain(body(s)))).join('');
    const host=document.createElement('div');host.className='slide-host';Object.assign(host.style,{position:'fixed',left:'0',top:'0',width:'960px',height:'540px',zIndex:'99999'});document.body.append(host);await document.fonts.ready;let minFit=1;
    try{for(const {s} of selected){CaptionRender.show(host,s);const content=Array.from(host.querySelectorAll('.slide-text')).find(e=>N(e.textContent)===N(body(s))),frame=content?.querySelector('.slide-text-frame');if(frame)minFit=Math.min(minFit,Number(frame.dataset.scale||1));}}finally{CaptionRender.release(host);host.remove();}
    return {spirit,expected,actual,proverbs,actualProverbs,count:p.slides.length,links:p.links.length,minFit};
   });
   assert.equal(data.actual,data.expected,choice.name+': generated text differs from selected manuscript');if(!data.spirit)assert.equal(data.actualProverbs,data.proverbs,choice.name+': a proverb paragraph was lost');assert.equal(data.links,data.count);assert(data.minFit>.985,choice.name+': body text exceeds its original box');assert.equal(await fingerprint(choice.id),beforeTemplate,choice.name+': source template was modified');
   const wait=page.waitForEvent('download');await page.click('#makeDownload');const download=await wait,file=path.join(temp,'audit.pptx');await download.saveAs(file);await page.waitForFunction(()=>!document.getElementById('makeDownload').disabled);
   const back=await page.evaluate(async data=>{
    const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0)),deck=await CaptionImport.deck(new File([bytes],'audit.pptx')),p=CaptionWorkspace.snapshot(),N=CaptionCore.normalize,plain=CaptionBuilder.plain,text=s=>(s.shapes||[]).filter(s=>s.type==='text').flatMap(s=>(s.paragraphs||[]).flatMap(p=>p.runs.map(r=>r.text||''))).join('');
    const missing=[];p.slides.forEach((s,i)=>{if(p.links[i]?.status!=='exact'||s.bodyIndex==null)return;const b=s.shapes[s.bodyIndex],body=(b.paragraphs||[]).flatMap(p=>p.runs.map(r=>r.text||'')).join('');if(!N(text(deck.slides[i])).includes(N(plain(body))))missing.push(i+1);});
    return {count:deck.slides.length,missing};
   },fs.readFileSync(file).toString('base64'));
   assert.equal(back.count,data.count);assert.deepEqual(back.missing,[],choice.name+': exported PPTX lost body text');
   const report={name:choice.name,mode:data.spirit?'full-text':'marked-and-numbered',slides:data.count,characters:data.actual.length,completeProverbs:!data.spirit,previewScale:+data.minFit.toFixed(4),generation:'pass',pptx:'pass'};reports.push(report);console.log(JSON.stringify(report));
  }
  assert.deepEqual(errors,[]);if(process.env.AUDIT_REPORT)fs.writeFileSync(process.env.AUDIT_REPORT,JSON.stringify({templates:reports,errors},null,2));console.log('PASS all '+reports.length+' Make choices: source order/characters, complete proverb paragraphs, UI generation and downloaded PPTX round-trip');
 }finally{await browser.close();fs.rmSync(temp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
