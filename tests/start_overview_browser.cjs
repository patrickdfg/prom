// Every manuscript starts in operator overview; manual view changes remain available.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/opt/pw-browsers/chromium',headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1550,height:960}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());await page.route('https://accounts.google.com/**',r=>r.abort());
  const base=process.env.PROM_BASE||'http://localhost:8765/';await page.goto(base+'index.html',{waitUntil:'domcontentloaded'});
  const pages=Array.from({length:3},(_,i)=>Array.from({length:5},(_,j)=>[{t:`${i+1}쪽 ${j+1}번째 말씀 내용입니다.`,c:j===1?'b':'k',...(j===2?{hex:'#cc2233'}:{})}]));
  const saved={app:'sermon-prompter',v:1,lines:5,mobile:false,template:1,name:'시작 화면 시험',pages,page:0,cursor:0};
  const openSaved=async()=>{await page.locator('#fileTab').click();await page.locator('#file').setInputFiles({name:'overview.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(saved))});await page.waitForFunction(()=>!document.getElementById('start').disabled);await page.locator('#start').click();await page.waitForFunction(()=>document.getElementById('view').style.display==='block');};
  const overview=async()=>{await page.waitForFunction(()=>document.getElementById('view').classList.contains('overview-mode'));const s=await page.evaluate(()=>({cards:document.querySelectorAll('#slideGrid .slide-card').length,pages:P.length,multiple:document.getElementById('viewMultiple').getAttribute('aria-pressed'),scroll:document.getElementById('view').classList.contains('local-scroll')}));assert.equal(s.cards,s.pages);assert(s.cards>0);assert.equal(s.multiple,'true');assert.equal(s.scroll,false);};
  await openSaved();await overview();assert.deepEqual(await page.evaluate(()=>JSON.parse(JSON.stringify(P))),pages);
  await page.locator('#viewSingle').click();await page.evaluate(()=>go(1,true));await page.waitForFunction(()=>!document.getElementById('view').classList.contains('overview-mode'));assert.deepEqual(await page.evaluate(()=>JSON.parse(JSON.stringify(P))),pages);
  await page.selectOption('#outputViewMode','scroll');await page.waitForFunction(()=>JSON.parse(localStorage.getItem('promWorkspaceV1')||'{}').page===1);await page.reload();await page.locator('#resume').click();await overview();assert.equal(await page.evaluate(()=>page),1,'resume retains the selected page');assert.equal(await page.locator('#outputViewMode').inputValue(),'scroll','operator overview does not change slideshow output mode');assert.deepEqual(await page.evaluate(()=>JSON.parse(JSON.stringify(P))),pages);
  // The previous single/scroll state never leaks into the next manuscript.
  await page.locator('#viewSingle').click();await page.evaluate(()=>document.getElementById('viewScroll').click());await page.locator('#back').click();await page.locator('#pasteTab').click();await page.locator('#paste').fill('새 붙여넣기 시험 원고입니다.\n\n할렐루야!\n\n'+('말씀을 듣고 성실하게 행하며 이웃을 사랑합니다. '.repeat(30)));await page.locator('#start').click();await overview();
  await page.locator('#viewSingle').click();await page.locator('#back').click();await openSaved();await overview();
  // Original PPT import used to force the operator back to a single page.
  const data=await page.evaluate(async()=>{const blob=await PromPptx.create(P,{count:5,title:'시작 화면 시험'});return new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(blob);});});
  await page.locator('#viewSingle').click();await page.locator('#back').click();await page.locator('#file').setInputFiles({name:'overview.pptx',mimeType:'application/vnd.openxmlformats-officedocument.presentationml.presentation',buffer:Buffer.from(data.split(',')[1],'base64')});await page.waitForFunction(()=>!document.getElementById('start').disabled);await page.locator('#start').click();await overview();assert.equal(await page.evaluate(()=>PromPptxOriginal.isActive()),true);assert.equal(await page.locator('#slideGrid .slide-card').count(),3);
  await page.locator('#viewSingle').click();assert.equal(await page.evaluate(()=>document.getElementById('view').classList.contains('overview-mode')),false,'single view remains manually available');assert.deepEqual(errors,[]);
  console.log('PASS startup overview for JSON, pasted manuscript, resume with saved page/colors, prior single/scroll modes and original PPT; output mode and manual view selection preserved');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
