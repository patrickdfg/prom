const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1550,height:1050}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://accounts.google.com/**',r=>r.abort());
  await page.goto((process.env.PROM_BASE||'http://127.0.0.1:8765/')+'make/');await page.waitForFunction(()=>window.PromMake?.get('builtin-dawn')&&window.MakeDawnCover);
  let source=null;if(process.env.DAWN_HWP)source={name:require('node:path').basename(process.env.DAWN_HWP),data:fs.readFileSync(process.env.DAWN_HWP).toString('base64')};
  const report=await page.evaluate(async source=>{
   const fallback=['<2026년 12월 3일 목요일 새벽말씀>','이번 주 주일에는','‘첫 주일 제목’라는 주제로','‘둘째 주일 제목’에 대해','깊이 말씀해 주셨습니다.','이어서 수요일에는 ‘수요일 제목’라는 주제로 말씀해 주셨습니다.','<2026년 12월 3일 목요일 새벽 잠언>','1. 첫째 말씀입니다.','문단이 바뀌어도 첫째의 내용입니다.','2. 둘째 말씀입니다.','둘째 말씀의 끝까지 모두 나옵니다.'];
   const rich=source?await CaptionImport.manuscriptRich(new File([Uint8Array.from(atob(source.data),c=>c.charCodeAt(0))],source.name)):{lines:fallback,richLines:fallback.map((text,paragraph)=>({text,paragraph,runs:[{text,hex:'000000'}]}))};
   const project={...rich,scriptName:source?.name||'261203 새벽.hwp',slides:[],links:[]},record=PromMake.get('builtin-dawn'),saved=JSON.stringify(record),before=JSON.stringify(project);
   const result=await MakePptEngine.generate(project,record,{}),blocks=CaptionContentRules.automatic(project).blocks;
   const norm=CaptionCore.normalize,body=s=>(s.shapes[s.bodyIndex]?.paragraphs||[]).map(p=>p.runs.map(r=>r.text||'').join('')).join('\n');
   const expected=blocks.map(b=>norm(b.chars.map(c=>c.ch).join(''))).join(''),actual=result.slides.filter(s=>s.editor).map(s=>norm(CaptionBuilder.plain(body(s)))).join('');
   const head=rich.lines.findIndex(s=>/새벽\s*잠언/.test(s)&&/^\s*[<〈\[【]/.test(s)),allProverbs=norm(rich.lines.slice(head+1).join('')),madeProverbs=result.slides.filter(s=>s.editor?.layout==='proverb').map(s=>norm(CaptionBuilder.plain(body(s)))).join('');
   const target=result.slides[0].shapes.find(s=>s.dawnSermonTitles),coverText=target?.paragraphs.map(p=>p.runs.map(r=>r.text).join('')).join('\n')||'';
   const originalFooter=record.fixedSlides[0].slide.shapes.find(s=>/기도로 준비/.test((s.paragraphs||[]).flatMap(p=>p.runs.map(r=>r.text)).join('')));
   const blob=await CaptionPptx.create({...project,slides:result.slides,links:result.links,exportSize:result.exportSize}),deck=await CaptionImport.deck(new File([blob],'dawn.pptx'));
   const exported=deck.slides.flatMap(s=>s.shapes).flatMap(s=>(s.paragraphs||[]).flatMap(p=>p.runs.map(r=>r.text||''))).join('\n');
   // Render the real slide on a visible preview surface, including the fitted cover title box.
   const preview=document.createElement('div');preview.id='dawnTestPreview';preview.className='slide-host';Object.assign(preview.style,{position:'fixed',left:'0',top:'0',width:'960px',height:'540px',zIndex:'99999'});document.body.append(preview);CaptionRender.show(preview,result.slides[0]);
   return {expected,actual,allProverbs,madeProverbs,coverText,topics:result.dawnTopics,original:JSON.stringify(record)===saved,projectUnchanged:JSON.stringify(project)===before,slideCount:result.slides.length,linkCount:result.links.length,proverbCount:blocks.filter(b=>b.layout==='proverb').length,exported,coverGeometrySame:['x','y','w','h'].every(k=>target[k]===originalFooter[k]),coverFont:target.paragraphs[0].runs[0].font,sourceFont:originalFooter.paragraphs[0].runs[0].font};
  },source);
  assert.equal(report.actual,report.expected,'every selected color/number character survives generation in source order');assert.equal(report.madeProverbs,report.allProverbs,'every paragraph in the explicit proverb section survives');
  assert(report.original&&report.projectUnchanged&&report.coverGeometrySame);assert.equal(report.coverFont,report.sourceFont);assert.equal(report.linkCount,report.slideCount);assert.equal(report.topics.day,4);assert(report.coverText.includes('주일말씀')&&report.coverText.includes('수요말씀'));
  for(const title of [...report.topics.sunday,...report.topics.wednesday])assert(report.exported.includes(title),'exported PPTX retains cover title');
  await page.evaluate(()=>document.fonts.ready);if(process.env.SHOT)await page.locator('#dawnTestPreview').screenshot({path:process.env.SHOT});
  const textFits=await page.locator('#dawnTestPreview .slide-text-frame').evaluateAll(es=>es.map(e=>Number(e.dataset.scale||1)));assert(textFits.every(n=>n>.985),'cover text is stored at a fitting size, not only visually shrunk');
  await page.evaluate(()=>{const host=document.getElementById('dawnTestPreview');CaptionRender.release(host);host.remove();});
  // Exercise the Make form itself, then export and reload generated data without modifying its source template.
  await page.selectOption('#makeTemplate','builtin-dawn');
  if(source)await page.locator('#makeScript').setInputFiles(process.env.DAWN_HWP);
  else{await page.click('details.manuscript-paste summary');await page.fill('#makePasteList textarea','<2026년 12월 3일 목요일 새벽말씀>\n주일말씀 제목: 첫째 제목\n수요말씀 제목: 수요 제목\n<2026년 12월 3일 목요일 새벽 잠언>\n1. 첫째 말씀입니다.\n문단을 나눠도 첫째입니다.\n2. 둘째 말씀입니다.');}
  await page.click('#makeRun');await page.waitForFunction(()=>!document.getElementById('makeRun').disabled);assert.equal(await page.locator('#makeDownload').isDisabled(),false);assert.match(await page.locator('#makeStatus').textContent(),/표지 주일·수요말씀 제목 자동 적용/);
  assert.deepEqual(errors,[]);console.log(`PASS ${source?'actual HWP':'synthetic manuscript'}: ${report.proverbCount} complete proverbs, all selected characters/links, Thu Sun+Wed cover, unchanged source/template/artwork/geometry/font, fitted preview and editable PPTX round-trip; Make form generation`);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
