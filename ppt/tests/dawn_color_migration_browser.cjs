// 예전 새벽 템플릿(자막·잠언 글자색 회청색/청록색)이 저장돼 있으면 검정으로 바뀌고, 사용자가 고친 것은 그대로이며 복구용 사본이 남는지 확인하는 시험
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/opt/pw-browsers/chromium',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1400,height:950}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('https://accounts.google.com/**',r=>r.abort());
  const url=(process.env.PROM_BASE||'http://127.0.0.1:8765/')+'make/';
  await page.goto(url);await page.waitForFunction(()=>window.PromMake?.get('builtin-dawn'));
  const fresh=await page.evaluate(()=>PromMake.get('builtin-dawn'));
  const colorsOf=l=>{const out=[];const walk=o=>{if(Array.isArray(o))o.forEach(walk);else if(o&&typeof o==='object'){if(typeof o.color==='string'&&'text' in o)out.push(o.color);Object.values(o).forEach(walk)}};walk(l);return [...new Set(out)]};
  assert.deepEqual(colorsOf(fresh.design.layouts.caption),['#000000']);assert.deepEqual(colorsOf(fresh.design.layouts.proverb),['#000000']);assert.equal(fresh.dawnTextColorVersion,1,'새로 만든 기본 템플릿에는 표시가 있다');
  // 예전 배포본: 글자색을 옛 값으로 되돌리고 표시를 뺀다
  const legacy=(rec,custom)=>{const o=structuredClone(rec);delete o.dawnTextColorVersion;o.builtinVersion=5;
   const paint=(l,c)=>{const walk=x=>{if(Array.isArray(x))x.forEach(walk);else if(x&&typeof x==='object'){if(x.color==='#000000'&&'text' in x)x.color=c;Object.values(x).forEach(walk)}};walk(l)};
   paint(o.design.layouts.caption,'#44546A');paint(o.design.layouts.proverb,'#335B74');
   if(custom==='caption')o.design.layouts.caption.background='#abcdef';      // 사용자가 고침
   return o};
  const put=rows=>page.evaluate(async rows=>{const d=await new Promise(ok=>{const r=indexedDB.open('prom-ppt-generation-templates',1);r.onsuccess=()=>ok(r.result)});await new Promise((ok,no)=>{const t=d.transaction('templates','readwrite');for(const r of rows)t.objectStore('templates').put(r);t.oncomplete=ok;t.onerror=()=>no(t.error)});d.close()},rows);
  const stored=()=>page.evaluate(async()=>{const d=await new Promise(ok=>{const r=indexedDB.open('prom-ppt-generation-templates',1);r.onsuccess=()=>ok(r.result)});const rows=await new Promise(ok=>{const r=d.transaction('templates').objectStore('templates').getAll();r.onsuccess=()=>ok(r.result)});d.close();return rows});
  // 1) 고치지 않은 예전 템플릿은 검정으로
  const old=legacy(fresh);assert.deepEqual(colorsOf(old.design.layouts.caption),['#44546A']);
  await put([old]);await page.reload();await page.waitForFunction(()=>PromMake.get('builtin-dawn')?.dawnTextColorVersion===1);
  let updated=await page.evaluate(()=>PromMake.get('builtin-dawn'));
  assert.deepEqual(colorsOf(updated.design.layouts.caption),['#000000']);assert.deepEqual(colorsOf(updated.design.layouts.proverb),['#000000']);
  assert.deepEqual(updated.design.layouts.cover,old.design.layouts.cover,'다른 레이아웃은 그대로');
  let rows=await stored();const backup=rows.find(r=>r.id.startsWith('__prom-template-backup__:builtin-dawn:textcolor-v5:'));assert(backup,'복구용 사본');assert.deepEqual(colorsOf(backup.design.layouts.caption),['#44546A']);
  // 2) 자막 레이아웃을 사용자가 고쳤으면 그 레이아웃은 그대로, 잠언만 검정으로
  const custom=legacy(fresh,'caption');
  await put([custom]);await page.reload();await page.waitForFunction(()=>PromMake.get('builtin-dawn')?.dawnTextColorVersion===1);
  updated=await page.evaluate(()=>PromMake.get('builtin-dawn'));
  assert.equal(updated.design.layouts.caption.background,'#abcdef');assert.deepEqual(colorsOf(updated.design.layouts.caption),['#44546A'],'고친 자막은 글자색도 그대로');assert.deepEqual(colorsOf(updated.design.layouts.proverb),['#000000']);
  // 3) 사용자의 개인 복사본은 건드리지 않는다
  const personal={...structuredClone(legacy(fresh)),id:'personal-dawn-copy',name:'개인 새벽 복제본',builtin:false};
  await put([legacy(fresh),personal]);await page.reload();await page.waitForFunction(()=>PromMake.get('builtin-dawn')?.dawnTextColorVersion===1);
  rows=await stored();assert.deepEqual(rows.find(r=>r.id===personal.id),personal,'개인 복사본은 그대로');
  assert.deepEqual(errors,[]);console.log('PASS dawn text color migration: untouched legacy copy turns black with a recovery backup, edited layouts and personal copies are preserved, fresh install is already black');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
