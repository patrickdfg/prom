// 한글 원고의 쪽 크기가 우리 PPT 크기(16:9)이면 쪽과 줄을 그대로 열고, 다른 크기는 지금처럼 프롬프터 규칙으로 만드는지 확인하는 시험
const{chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/opt/pw-browsers/chromium',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.abort());
  await page.goto('http://localhost:8765/index.html',{waitUntil:'domcontentloaded'});
  // PROM 표식이 없는(= 한글에서 새로 만든) 문서를 흉내 내려고 내보낸 HWPX 의 스타일 이름과 쪽 크기를 바꾼다
  const make=(opts)=>page.evaluate(async o=>{
   const k=t=>[{t,c:'k'}];
   const pages=[[k('첫째 줄'),[],k('셋째 줄'),k('넷째 줄'),k('다섯째 줄')],[k('둘째 쪽 첫 줄'),k('둘째 쪽 둘째 줄'),k('>>')],[k('셋째 쪽')]];
   const blob=await PromHwpx.create(pages,{count:5}),zip=await JSZip.loadAsync(await blob.arrayBuffer());
   let h=await zip.file('Contents/header.xml').async('string');h=h.replace(/PROM (\d+)줄/g,'Slide $1');zip.file('Contents/header.xml',h);
   let s=await zip.file('Contents/section0.xml').async('string');
   if(o.size)s=s.replace(/(<hp:pagePr[^>]*?)width="\d+" height="\d+"/,`$1width="${o.size[0]}" height="${o.size[1]}"`);
   for(const [a,b] of o.repl||[])s=s.replace(a,b);
   zip.file('Contents/section0.xml',s);
   return Array.from(await zip.generateAsync({type:'uint8array'}));
  },opts);
  const open=async bytes=>{await page.click('#back').catch(()=>{});await page.setInputFiles('#file',{name:'slide.hwpx',mimeType:'application/octet-stream',buffer:Buffer.from(bytes)});await page.waitForFunction(()=>!!pending);const asis=await page.evaluate(()=>!!pending.asis);await page.click('#start');await page.waitForFunction(()=>document.getElementById('view').style.display==='block');return {asis,...await page.evaluate(()=>({lines:LINES,rows:P.map(pg=>pg.map(l=>l.map(r=>r.t).join('')))}))};};
  // 1) 우리 PPT 크기(210×118mm): 쪽·줄·빈 줄·>> 까지 그대로
  const same=await open(await make({}));
  assert.equal(same.asis,true,'PPT 크기는 그대로 열기');
  assert.equal(JSON.stringify(same.rows),JSON.stringify([['첫째 줄','','셋째 줄','넷째 줄','다섯째 줄'],['둘째 쪽 첫 줄','둘째 쪽 둘째 줄','>>','',''],['셋째 쪽','','','','']]),'쪽 구성이 그대로');
  assert.equal(same.lines,5);
  // 이 프로그램이 내보낸 HWPX(PROM 표식 있음)를 한글에서 고쳐 올려도 다시 채우지 않고 쪽·줄·빈 줄·>> 를 그대로 연다
  const mine=await page.evaluate(async()=>{const k=t=>[{t,c:'k'}];const pages=[[k('앞쪽 첫 줄'),[],k('앞쪽 셋째 줄'),k('>>'),[]],[k('뒤쪽 한 줄'),[],[],[],[]]];const blob=await PromHwpx.create(pages,{count:5});return Array.from(new Uint8Array(await blob.arrayBuffer()))});
  const kept=await open(mine);
  assert.equal(JSON.stringify(kept.rows),JSON.stringify([['앞쪽 첫 줄','','앞쪽 셋째 줄','>>',''],['뒤쪽 한 줄','','','','']]),'PROM 표식 HWPX 도 쪽·줄 그대로');
  // 가로·세로가 바뀐 같은 16:9 쪽도 PPT 크기로 본다
  assert.equal((await open(await make({size:[33449,59528]}))).asis,true,'방향이 달라도 16:9');
  // 2) A4 같은 다른 크기는 지금처럼 프롬프터 규칙으로 만든다
  const a4=await open(await make({size:[59528,84186]}));
  assert.equal(a4.asis,false,'A4 는 그대로 열지 않는다');
  // 3) 한글이 한 문단을 두 줄로 나눈 자리(줄 배치)와 쪽이 넘어간 자리(세로 위치 되감김)를 그대로 따른다
  const seg=(tp,v)=>`<hp:lineseg textpos="${tp}" vertpos="${v}" vertsize="1000" textheight="1000" baseline="800" spacing="0" horzpos="0" horzsize="100" flags="0"/>`;
  const cut=await open(await make({repl:[['<hp:t>첫째 줄</hp:t></hp:run>','<hp:t>가나다라마바</hp:t></hp:run><hp:linesegarray>'+seg(0,0)+seg(3,2000)+'</hp:linesegarray>'],['<hp:t>셋째 줄</hp:t></hp:run>','<hp:t>셋째 줄</hp:t></hp:run><hp:linesegarray>'+seg(0,0)+'</hp:linesegarray>']]}));
  assert.equal(cut.asis,true);
  assert.equal(cut.rows[0][0],'가나다');assert.equal(cut.rows[0][1],'라마바','줄 배치 자리에서 줄을 나눈다');
  assert.equal(cut.rows[1][0],'셋째 줄','세로 위치가 되감기면 새 쪽');
  assert.deepEqual(errors,[]);console.log('PASS slide-size (16:9) HWPX opens as-is with pages, rows, blank rows and >>; other sizes keep the normal pagination; exported HWPX also keeps pages and rows; layout line cuts and page rewinds are followed');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
