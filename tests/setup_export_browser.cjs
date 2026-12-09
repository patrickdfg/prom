const{chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'prom-setup-export-'));
 try{
  const context=await browser.newContext({acceptDownloads:true,viewport:{width:1440,height:1000}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await context.route('https://accounts.google.com/**',r=>r.abort());await page.addInitScript(()=>window.showSaveFilePicker=undefined);
  await page.goto((process.env.PROM_BASE||'http://localhost:8765/')+'index.html');
  const buttons=['#setupSaveHwpx','#setupSavePptx'];for(const id of buttons){assert(await page.locator(id).isVisible());assert(await page.locator(id).isDisabled());}
  assert.deepEqual(await page.locator('.start-actions button').evaluateAll(es=>es.map(e=>e.id)),['setupSaveHwpx','setupSavePptx','start']);
  assert.deepEqual(await page.locator('.setup-save-label').allTextContents(),['한글 저장','PPT 저장']);
  const state=()=>page.evaluate(()=>JSON.stringify({P,page,cursor,LINES,MOBILE,MFS,MAXW,TARGET,MOBILE_LINES,pageTemplate,pageRules,lastSrc,pending,dirty,theme:document.getElementById('theme').value,view:document.getElementById('view').style.display,workspace:localStorage.getItem('promWorkspaceV1')}));
  const plain=pages=>pages.map(pg=>pg.map(l=>l.map(r=>r.t).join('')).join('\n').trimEnd());
  const download=async kind=>{const before=await state(),wait=page.waitForEvent('download');await page.click(kind==='hwpx'?buttons[0]:buttons[1]);const d=await wait;assert(d.suggestedFilename().endsWith('.'+kind));const f=path.join(dir,'export.'+kind);await d.saveAs(f);await page.waitForFunction(()=>!document.querySelector('#setupSaveHwpx').disabled);const after=await state();assert.deepEqual(Object.keys(JSON.parse(before)).filter(k=>JSON.stringify(JSON.parse(before)[k])!==JSON.stringify(JSON.parse(after)[k])),[],'quick export changed these workspace fields');return {filename:d.suggestedFilename(),bytes:fs.readFileSync(f).toString('base64')};};
  const read=async({bytes},kind)=>page.evaluate(async({bytes,kind})=>{const data=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));if(kind==='hwpx'){const r=await parseHwpx(data.buffer);return {pages:r.pages,lines:r.lines,template:r.template,pageSettings:r.pageSettings};}const z=await JSZip.loadAsync(data),slides=Object.keys(z.files).filter(s=>/^ppt\/slides\/slide\d+\.xml$/.test(s)).sort((a,b)=>+a.match(/slide(\d+)/)[1]-+b.match(/slide(\d+)/)[1]),pages=[];for(const name of slides){const doc=new DOMParser().parseFromString(await z.file(name).async('string'),'application/xml');pages.push(Array.from(doc.getElementsByTagNameNS('*','p')).map(p=>Array.from(p.getElementsByTagNameNS('*','t')).map(t=>t.textContent).join('')));}return {pages};},{bytes,kind});
  // A fresh setup exports even when no prompter pages have ever been opened.
  await page.locator('#file').setInputFiles({name:'첫 화면.txt',mimeType:'text/plain',buffer:Buffer.from('처음 화면에서 바로 저장합니다.')});await page.waitForFunction(()=>!document.getElementById('start').disabled);
  for(const kind of ['hwpx','pptx']){await download(kind);assert.equal(await page.evaluate(()=>P.length),0);}
  // An existing draft remains available even when a different input is exported from setup.
  await page.evaluate(()=>{baseName='기존 작업';openPrompter([[[{t:'기존 원고를 그대로 보존합니다.',c:'k'}]]]);});await page.waitForFunction(()=>!!localStorage.getItem('promWorkspaceV1'));await page.click('#back');await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(800); // Let the pre-existing workspace's 700ms autosave settle before checking export isolation.
  const sample='<2026년 12월 9일 수요일 새벽말씀>\n할렐루야!\n\n'+('원고의 문장을 빠짐없이 읽고 내용을 그대로 보존합니다. '.repeat(12))+'\n\n<2026년 12월 9일 수요일 새벽 잠언>\n1. 첫째 잠언을 모두 보존합니다.\n이어서 같은 항목을 끝까지 읽습니다.\n\n2. 둘째 잠언도 모두 보존합니다.';
  for(const [count,template]of [[3,'1'],[5,'2'],[7,'3']]){
   await page.check(`input[name=lines][value="${count}"]`);await page.selectOption('#pageTemplate',template);
   if(process.env.SETUP_HWP)await page.locator('#file').setInputFiles(process.env.SETUP_HWP);else await page.locator('#file').setInputFiles({name:'원고.txt',mimeType:'text/plain',buffer:Buffer.from(sample)});
   await page.waitForFunction(()=>!document.getElementById('start').disabled);const h=await download('hwpx'),p=await download('pptx'),rh=await read(h,'hwpx'),rp=await read(p,'pptx');
   assert.equal(rh.lines,count);assert.equal(rh.template,+template);await page.click('#start');await page.waitForFunction(()=>document.getElementById('view').style.display==='block');const started=await page.evaluate(()=>JSON.parse(JSON.stringify(P)));
   assert.deepEqual(plain(rh.pages),plain(started),'HWPX pages match actual start');assert.deepEqual(rp.pages.map(p=>p.join('\n').trimEnd()),plain(started),'PPTX text and slide boundaries match actual start');await page.click('#back');await page.waitForTimeout(800);
  }
  // Pasted text uses the active tab, not the previously loaded file.
  await page.click('#pasteTab');await page.fill('#paste','붙여넣은 새 원고입니다.\n\n이 내용만 저장해야 합니다.');const pasted=await download('hwpx');assert.match(pasted.filename,/붙여 넣은 원고/);const rp=await read(pasted,'hwpx');assert(plain(rp.pages).join('').includes('붙여넣은 새 원고'));assert(!plain(rp.pages).join('').includes('잠언'));
  await page.fill('#paste','');for(const id of buttons)await page.waitForFunction(id=>document.querySelector(id).disabled,id);
  // Saved files retain their stored page settings, font, literal blank rows and colors.
  await page.click('#fileTab');const saved={app:'sermon-prompter',v:1,lines:4,template:2,pages:[[[{t:'저장 원고',c:'k'}],[],[{t:'강조 문구',c:'b',hex:'#cc2233'}],[{t:'마지막 줄',c:'k'}]]],meta:{font:'맑은 고딕'}};
  await page.locator('#file').setInputFiles({name:'보관.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(saved))});await page.waitForFunction(()=>!document.getElementById('start').disabled);const stored=await download('hwpx'),back=await read(stored,'hwpx');assert.equal(back.lines,4);assert.deepEqual(plain(back.pages),plain(saved.pages));
  const font=await page.evaluate(async bytes=>{const z=await JSZip.loadAsync(bytes,{base64:true});return z.file('Contents/header.xml').async('string');},stored.bytes);assert(font.includes('맑은 고딕'));assert(font.toUpperCase().includes('#CC2233'));
  // Cancel leaves both actions usable and never opens/changes the current workspace.
  await page.evaluate(()=>window.showSaveFilePicker=async()=>{throw new DOMException('cancel','AbortError')});const before=await state();let unexpected=false;page.on('download',()=>unexpected=true);await page.click(buttons[0]);await page.waitForFunction(()=>!document.querySelector('#setupSaveHwpx').disabled);assert.equal(await state(),before);assert.equal(unexpected,false);
  assert.equal(await page.locator('.format-save svg').count(),2,'document icons survive downloads and picker cancellation');
  await page.setViewportSize({width:390,height:844});await page.locator('.start-actions').scrollIntoViewIfNeeded();const bounds=await page.locator('.start-actions button').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,width:innerWidth}}));assert(bounds.every(r=>r.left>=0&&r.right<=r.width),'buttons fit mobile viewport');assert(bounds[0].right<=bounds[1].left&&bounds[1].right<=bounds[2].left,'start stays rightmost on phones');if(process.env.SHOT)await page.screenshot({path:process.env.SHOT});
  assert.deepEqual(errors,[]);console.log('PASS setup HWPX/PPTX download without starting: input/previous draft/autosave preservation; 3/5/7 rows and templates 1/2/3 match start; paste, saved font/colors/blank rows, cancel and mobile buttons');
 }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
