// 3·4줄 선택과 저장 왕복 및 140% 배율의 일정한 글자 높이·줄 위치를 확인한다.
const{chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true}),dir=fs.mkdtempSync(path.join(os.tmpdir(),'prom-rows-'));
 try{
  const context=await browser.newContext({acceptDownloads:true,viewport:{width:1920,height:1080}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await context.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.abort());await page.addInitScript(()=>window.showSaveFilePicker=undefined);
  if(process.env.ROWS_BEFORE)await context.route('**/index.html',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('.review-base/index.html','utf8')}));
  await page.goto('http://localhost:8765/index.html',{waitUntil:'domcontentloaded'});
  const geometry=()=>page.evaluate(()=>({font:parseFloat(getComputedStyle(document.getElementById('page')).fontSize),rows:[...document.querySelectorAll('#lines .ln')].map(row=>{const r=row.getBoundingClientRect(),s=row.firstElementChild,b=s?.getBoundingClientRect();return{center:(r.top+r.bottom)/2,height:r.height,textHeight:b?.height||0,width:b?.width||0,available:row.clientWidth-parseFloat(getComputedStyle(row).paddingLeft||0)}})}));
  for(const count of [3,4]){
   await page.evaluate(n=>{setMode(false);LINES=n;pageTemplate=2;nextCueLine=()=>null;openPrompter([Array.from({length:n},()=>[{t:'짧은 문장입니다.',c:'k'}]),Array.from({length:n},()=>[{t:'아주 길게 이어지는 원고의 내용을 끝까지 읽습니다.',c:'k'}])]);setPageScale(140);go(0);},count);await page.click('#viewSingle');
   const short=await geometry();await page.evaluate(()=>go(1));const long=await geometry();
   if(process.env.ROWS_BEFORE){console.log('BEFORE',count,{shortFont:short.font,longFont:long.font,shortHeight:short.rows[0].textHeight,longHeight:long.rows[0].textHeight});continue;}
   assert(Math.abs(short.font-long.font)<.1,'같은 배율에서 모든 쪽 글자 크기가 같다');assert(Math.abs(short.rows[0].textHeight-long.rows[0].textHeight)<1,'긴 줄도 글자 높이가 줄지 않는다');
   await page.evaluate(()=>setPageScale(100));const normal=await geometry();await page.evaluate(()=>setPageScale(140));const zoomed=await geometry();
   assert(Math.abs(zoomed.font/normal.font-1.4)<.01);zoomed.rows.forEach((r,i)=>assert(Math.abs(r.center-normal.rows[i].center)<1,'100%와 140%의 줄 위치·간격 유지'));
   assert(zoomed.rows.every(r=>r.textHeight<r.height),'글자가 줄 높이를 넘지 않는다');
   await page.screenshot({path:path.join(dir,'rows-'+count+'-140.png')});
   // 실제 파일 가져오기: 1·2·3번 템플릿에서 3/4줄 생성, 원고와 저장 상태 보존.
   for(const template of [1,2,3]){
    await page.click('#back');await page.selectOption('#pageTemplate',String(template));await page.check('input[name=lines][value="'+count+'"]');
    const raw='할렐루야!\n\n오늘은 말씀을 기억하며 함께 살아가는 방법을 생각해 보겠습니다. 사랑과 감사로 서로를 돕고 작은 일부터 실천합시다.\n\n잠언\n\n1. 날마다 좋은 마음으로 시작합니다.\n\n2. 어려운 이웃을 사랑으로 돕고 끝까지 함께 걸어가는 사람이 됩시다.';
    await page.setInputFiles('#file',{name:'rows.txt',mimeType:'text/plain',buffer:Buffer.from(raw)});await page.waitForFunction(()=>!!pending);await page.click('#start');await page.waitForFunction(()=>document.getElementById('view').style.display==='block');
    if(template===2){await page.click('#viewSingle');await page.evaluate(()=>{setPageScale(140);go(0)});await page.screenshot({path:path.join(dir,'generated-'+count+'-template2-140.png')});}
    const before=await page.evaluate(()=>({lines:LINES,template:pageTemplate,pages:snapshotPages()}));assert.equal(before.lines,count);assert(before.pages.every(pg=>pg.length<=count));
    const output=before.pages.flat(2).map(r=>r.t).join('').replace(/\s|>>/g,'');assert.equal(output,raw.replace(/\s/g,''),'원고 글자 보존');
    await page.click('#save');const[d]=await Promise.all([page.waitForEvent('download'),page.click('#saveProject')]);const file=path.join(dir,count+'-'+template+'.json');await d.saveAs(file);
    await page.click('#back');await page.setInputFiles('#file',file);await page.waitForFunction(()=>!!pending);await page.click('#start');assert.equal(await page.evaluate(()=>LINES),count);assert.equal(await page.evaluate(()=>pageTemplate),template);assert.deepEqual(await page.evaluate(()=>snapshotPages()),before.pages);
    await page.waitForTimeout(800);await page.reload();await page.click('#resume');assert.equal(await page.evaluate(()=>LINES),count);assert.equal(await page.evaluate(()=>pageTemplate),template);
   }
  }
  if(!process.env.ROWS_BEFORE){
   const id='12345678-1234-1234-1234-123456789abc',output=await context.newPage();output.on('pageerror',e=>errors.push(e.message));await output.goto('http://localhost:8765/audience.html#'+id);
   await page.evaluate(id=>window.rowsTestChannel=new BroadcastChannel('prom-display-'+id),id);
   const frame=async(n,long)=>{await page.evaluate(({n,long})=>rowsTestChannel.postMessage({type:'frame',extra:{},pages:Array.from({length:n},()=>[{t:long?'길게 이어지는 말씀을 사랑과 감사로 끝까지 읽습니다.':'짧은 말씀입니다.',c:'k'}]),lines:n,page:long?1:0,total:2,cursor:0,font:'',bold:true,dark:true}),{n,long});await output.waitForFunction(n=>document.querySelectorAll('#display .ln').length===n,n);await output.waitForTimeout(60)};
   const outMetrics=()=>output.evaluate(()=>({font:parseFloat(getComputedStyle(document.getElementById('display')).fontSize),rows:[...document.querySelectorAll('#display .ln')].map(r=>{const b=r.getBoundingClientRect();return {center:(b.top+b.bottom)/2,height:r.firstElementChild.getBoundingClientRect().height}})}));
   await frame(3,false);await output.click('#fullscreen');await output.waitForFunction(()=>!!document.fullscreenElement);await output.click('#displayToolsToggle');for(let i=0;i<4;i++)await output.click('#scrollTextLarger');
   for(const n of [3,4]){await frame(n,false);const a=await outMetrics();await frame(n,true);const b=await outMetrics();assert.equal(a.font,b.font);assert(Math.abs(a.rows[0].height-b.rows[0].height)<1,'송출창에서도 긴 줄의 글자 높이를 유지한다');await output.click('#scrollTextReset');const normal=await outMetrics();for(let i=0;i<4;i++)await output.click('#scrollTextLarger');const zoom=await outMetrics();zoom.rows.forEach((r,i)=>assert(Math.abs(r.center-normal.rows[i].center)<1,'송출창의 줄 위치는 100%와 같다'));await output.screenshot({path:path.join(dir,'output-'+n+'-140.png')});}
   await output.close();
  }
  if(!process.env.ROWS_BEFORE){await page.click('#back');assert.equal(await page.locator('#desktopLines input').count(),5);assert.deepEqual(errors,[]);console.log('PASS 3/4-row choices, all templates, source text, JSON save/reopen/autorestore, 140% fixed font height and row positions; screenshots '+dir);}
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
