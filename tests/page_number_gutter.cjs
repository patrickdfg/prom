// 전체화면·스크롤·송출창에서 쪽 번호가 본문 글자와 겹치지 않는지(쪽 번호 자리만큼 본문 왼쪽 여백) 확인하는 시험
const{chromium}=require('playwright'),assert=require('node:assert/strict');
const manuscript=()=>{const k=t=>({t,c:'k'}),r=t=>({t,c:'r'});const page=(n,lines)=>[[k(lines[0]),r(String(n))],...lines.slice(1).map(t=>[k(t)])];
  return [page(12,['우리가 세상을 이기는 승리는 이것이니','곧 우리의 믿음이니라 그러므로 우리는','믿음으로 말미암아 의롭다 하심을','받았으니 하나님과 함께 화평을','누리게 하셨느니라 할렐루야 아멘']),
          page(13,['그러므로 이제 그리스도 예수 안에 있는','자들에게 결코 정죄함이 없나니 이는','생명의 성령의 법이 죄와 사망의 법에서','너를 해방하였음이라 우리가 육신을','따르지 않고 성령을 따라 행하느니라']),
          page(14,['그런즉 이제 둘이 아니요 한 몸이라','그러므로 하나님이 짝지어 주신 것을','사람이 나누지 못할지니라 다시 말하자면','이제는 내가 사는 것이 아니요 오직','내 안에 사시는 그리스도시니라 아멘'])];};
const measure=(root)=>`(()=>{const R=el=>{const b=el.getBoundingClientRect();return{l:b.left,r:b.right,t:b.top,b:b.bottom}};
  const nums=[...document.querySelectorAll('#pageNumLayer .pn')].filter(e=>!e.hidden&&e.offsetParent!==null).map(e=>({text:e.textContent,...R(e)}));
  const rows=[...document.querySelectorAll('${root} .ln, ${root} .scroll-line')].map(e=>{const s=e.querySelector('span')||e;const b=s.getBoundingClientRect();return{text:e.textContent.trim().slice(0,12),...R(e),tl:b.left,tr:b.right,tt:b.top,tb:b.bottom}}).filter(r=>r.text);
  const overlaps=[];for(const n of nums)for(const r of rows){const ix=Math.min(n.r,r.tr)-Math.max(n.l,r.tl),iy=Math.min(n.b,r.tb)-Math.max(n.t,r.tt);if(ix>1&&iy>1)overlaps.push(n.text+'/'+r.text+'/'+Math.round(ix));}
  return{nums,rows,overlaps};})()`;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/opt/pw-browsers/chromium',headless:true});
 try{
  const ctx=await browser.newContext({viewport:{width:1920,height:1080}});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.abort());
  await page.goto('http://localhost:8765/index.html',{waitUntil:'domcontentloaded'});
  await page.evaluate(pages=>{setMode(false);LINES=5;openPrompter(pages);document.getElementById('viewSingle').click();},manuscript());
  await page.waitForTimeout(300);

  // 1) 조작창 쪽 보기: 쪽 번호가 보이면 본문 왼쪽이 번호 오른쪽보다 뒤에서 시작한다
  const originalPages=await page.evaluate(()=>JSON.stringify(P));
  const pad=await page.evaluate(()=>parseFloat(getComputedStyle(document.getElementById('lines')).paddingLeft));
  let m=await page.evaluate(measure('#page'));
  assert.equal(m.nums.length,1,'쪽 번호 하나');assert.equal(m.nums[0].text,"11");assert.equal(Math.round(m.nums[0].l),8,'쪽 번호는 왼쪽에서 8px');
  assert(m.overlaps.length===0,'쪽 보기에서 겹침 없음: '+JSON.stringify(m.overlaps));
  assert(m.rows.every(r=>r.tl>=m.nums[0].r+8),'쪽 보기 본문이 번호 오른쪽 뒤에서 시작: '+m.rows.map(r=>Math.round(r.tl)).join(','));
  assert(pad>0,'쪽 번호 자리만큼 왼쪽 여백이 있다');

  // 2) 단독 전체화면(발표 화면)
  await page.evaluate(()=>{document.getElementById('view').classList.add('solo-presentation');fit();render();});
  await page.waitForTimeout(300);
  m=await page.evaluate(measure('#page'));
  assert(m.overlaps.length===0,'전체화면에서 겹침 없음: '+JSON.stringify(m.overlaps));
  assert(m.rows.every(r=>r.tl>=m.nums[0].r+8),'전체화면 본문이 번호 오른쪽 뒤에서 시작');
  const stage=await page.evaluate(()=>document.getElementById('stage').getBoundingClientRect().left);
  assert.equal(Math.round(stage),0,'단독 발표는 화면 전체를 쓴다');

  // 3) 쪽 번호를 끄면 여백도 없어진다
  await page.evaluate(()=>{document.getElementById('view').classList.remove('solo-presentation');fit();render();});
  await page.click('#pageNumOpt',{force:true});
  await page.waitForTimeout(200);
  const off=await page.evaluate(()=>({pad:parseFloat(getComputedStyle(document.getElementById('lines')).paddingLeft),hidden:document.getElementById('pageNumLayer').hidden,on:document.getElementById('pageNumOpt').checked}));
  assert.equal(off.on,false,'쪽 체크 해제');assert.equal(off.hidden,true,'쪽 번호 숨김');assert.equal(off.pad,0,'쪽 번호를 끄면 여백 없음');
  await page.click('#pageNumOpt',{force:true});
  await page.waitForTimeout(200);

  // 4) 스크롤 보기
  await page.evaluate(()=>document.getElementById('viewScroll').click());
  await page.waitForTimeout(800);
  const s=await page.evaluate(()=>{const R=el=>{const b=el.getBoundingClientRect();return{l:b.left,r:b.right,t:b.top,b:b.bottom}};
    const nums=[...document.querySelectorAll('#pageNumLayer .pn')].filter(e=>!e.hidden&&e.offsetParent!==null).map(e=>({text:e.textContent,...R(e)}));
    const rows=[...document.querySelectorAll('#localScroll .scroll-line')].map(e=>({text:e.textContent.trim().slice(0,12),...R(e)})).filter(r=>r.text);
    const flow=R(document.querySelector('#localScroll .scroll-flow'));const overlaps=[];
    for(const n of nums)for(const r of rows){const ix=Math.min(n.r,r.r)-Math.max(n.l,r.l),iy=Math.min(n.b,r.b)-Math.max(n.t,r.t);if(ix>1&&iy>1)overlaps.push(n.text+'/'+r.text+'/'+Math.round(ix));}
    return{nums,rows,flow,overlaps};});
  assert(s.nums.length>0,'스크롤 보기에도 쪽 번호');assert(s.overlaps.length===0,'스크롤 보기 겹침 없음: '+JSON.stringify(s.overlaps));
  assert(s.rows.every(r=>r.l>=s.nums[0].r+8),'스크롤 본문이 번호 오른쪽 뒤에서 시작');

  // 5) 송출창(프로젝터) 쪽 보기
  const id='11111111-2222-3333-4444-555555555555';
  const out=await ctx.newPage();const outErrors=[];out.on('pageerror',e=>outErrors.push(e.message));
  await out.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/,r=>r.abort());
  await out.goto('http://localhost:8765/audience.html#'+id,{waitUntil:'domcontentloaded'});
  await out.waitForTimeout(300);
  await page.evaluate(({id,pages})=>{const ch=new BroadcastChannel('prom-display-'+id);
    ch.postMessage({type:'frame',extra:{},originalKey:null,originalAspect:null,originalSlide:null,pageNumber:11,nextCue:'',pages,page:0,total:3,lines:5,cursor:0,readingAnchor:0.2,range:pages.map((_,i)=>[i*10,i*10+5]),dim:true,focus:'#ffff00',font:'',bold:true,dark:true,bg:null});},{id,pages:manuscript()[0]});
  await out.waitForTimeout(600);
  const a=await out.evaluate(()=>{const R=el=>{const b=el.getBoundingClientRect();return{l:b.left,r:b.right,t:b.top,b:b.bottom}};
    const num=document.getElementById('manuscriptPageNumber'),d=document.getElementById('display');
    const rows=[...d.querySelectorAll('.ln')].map(e=>{const s=e.querySelector('span')||e;const b=s.getBoundingClientRect();return{text:e.textContent.trim().slice(0,12),...R(e),tl:b.left,tr:b.right,tt:b.top,tb:b.bottom}}).filter(r=>r.text);
    const n={text:num.textContent,...R(num)};const overlaps=[];
    for(const r of rows){const ix=Math.min(n.r,r.tr)-Math.max(n.l,r.tl),iy=Math.min(n.b,r.tb)-Math.max(n.t,r.tt);if(ix>1&&iy>1)overlaps.push(r.text+'/'+Math.round(ix));}
    return{num:n,rows,overlaps,pad:parseFloat(getComputedStyle(d).paddingLeft),right:R(d).r};});
  assert.equal(a.num.text,'11','송출창 쪽 번호');assert.equal(Math.round(a.num.l),8,'송출창도 왼쪽 8px');assert(a.pad>0,'송출창도 번호 자리만큼 여백');
  assert(a.overlaps.length===0,'송출창 겹침 없음: '+JSON.stringify(a.overlaps));
  assert(a.rows.every(r=>r.tl>=a.num.r+8),'송출창 본문이 번호 오른쪽 뒤에서 시작');
  assert(a.rows.every(r=>r.tr<=a.right+2),'여백을 준 뒤에도 본문이 화면 오른쪽을 넘지 않는다 '+a.rows.map(r=>Math.round(r.tr)+'/'+Math.round(a.right)).join(','));
  assert.deepEqual(errors,[]);assert.deepEqual(outErrors,[]);

  // 6) 쪽 번호와 본문이 원래 겹치지 않는 넓은 화면에서는 쓸데없는 여백이 남지 않는다
  await page.setViewportSize({width:2560,height:1080});
  await page.evaluate(()=>{if(document.getElementById('view').classList.contains('local-scroll'))document.getElementById('viewSingle').click();});
  await page.waitForTimeout(400);
  const wide=await page.evaluate(()=>{const L=document.getElementById('lines'),n=[...document.querySelectorAll('#pageNumLayer .pn')].filter(e=>!e.hidden)[0];return{pad:parseFloat(getComputedStyle(L).paddingLeft),numRight:n?n.getBoundingClientRect().right:0,linesLeft:L.getBoundingClientRect().left};});
  assert(wide.linesLeft>wide.numRight,'넓은 화면은 번호와 본문이 떨어져 있다');
  assert.equal(wide.pad,0,'겹치지 않으면 여백을 두지 않는다');
  assert.equal(await page.evaluate(()=>JSON.stringify(P)),originalPages,'위치와 여백 조정으로 원고 쪽·줄·색상이 바뀌지 않는다');

  // 7) 세 자리 쪽 번호도 첫 렌더에서 본문 폭을 다시 맞춘다.
  await page.setViewportSize({width:1920,height:1080});
  await page.evaluate(pages=>{const plain=pages.map(pg=>pg.map(row=>row.filter(r=>r.c!=='r')));openPrompter(Array.from({length:120},(_,i)=>structuredClone(plain[i%plain.length])));go(118,true);document.getElementById('viewSingle').click();},manuscript());
  await page.waitForTimeout(300);m=await page.evaluate(measure('#page'));
  assert.equal(m.nums[0].text,'119');assert.equal(Math.round(m.nums[0].l),8);assert.equal(m.overlaps.length,0,'세 자리 번호도 첫 표시에서 겹치지 않는다');assert(m.rows.every(r=>r.tl>=m.nums[0].r+8),'세 자리 번호 뒤에 본문 간격을 유지한다');
  console.log('PASS 쪽 번호 자리만큼 본문 왼쪽 여백 — 조작창 쪽 보기·단독 전체화면·스크롤 보기·송출창 모두 겹침 없음, 쪽을 끄면 여백 제거, 본문이 오른쪽으로 넘치지 않음, 겹치지 않는 화면은 여백 없음');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
