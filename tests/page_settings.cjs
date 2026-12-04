// 원고 배치 설정의 충돌 방지·쪽 경계·빈 줄·이어짐 및 원문 보존을 확인한다.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),R=require('../page-settings.js');
const row=(t,id,extra={})=>({runs:[{t,c:'k'}],paragraphId:id,...extra}),text=pages=>pages.flat(2).map(r=>r.t).join('').replace(/\s|>>/g,'');
for(const K of [3,4,5,6,7]){
 const lines=[row('첫 문단',0),row('둘째 문단',1),row('셋째 문단',2)];const source=JSON.stringify(lines),base=R.preset(1,K);
 assert.equal(R.paginate(lines,K,base).length,1);
 assert.equal(R.paginate(lines,K,{...base,mode:'paragraph'}).length,3);
 assert.equal(R.paginate(lines,K,{...base,mode:'paragraph',mergeShort:true}).length,1);
 const gaps=R.paginate(lines,K,{...base,gap:true});assert(gaps.some(pg=>pg.some(l=>!l.length)));assert(gaps.every(pg=>pg.length<=K&&pg[0].length));
 const hard=[row('앞',0),row('뒤',0,{brk:true})];assert.equal(R.paginate(hard,K,base).length,2);assert.equal(R.paginate(hard,K,{...base,keepBreaks:false}).length,1);
 const long=Array.from({length:K+1},(_,i)=>row('문장'+i,0));const arrows=R.paginate(long,K,{...base,arrows:true});assert(arrows[0].at(-1).at(-1).t.includes('>>'));assert(!arrows[1].flat().some(r=>r.t.includes('>>')));assert.equal(text(arrows),text(R.paginate(long,K,base)));
 const proverb=[row('설명',0),row('잠언하나',1,{runs:[{t:'잠언하나',c:'b',dawnStart:true}]}),row('잠언둘',2,{runs:[{t:'잠언둘',c:'k',dawnStart:true}]})];assert.equal(R.paginate(proverb,K,R.preset(3,K)).length,3);
 assert.equal(JSON.stringify(lines),source);
}
assert.equal(R.preset(2,3).wrap,'fill');assert.equal(R.preset(2,4).wrap,'meaning');assert.equal(R.normalize({mode:'continuous',wrap:'fill',mergeShort:true}).mergeShort,false);assert.equal(R.normalize({mode:'both',wrap:'fill'}),null);
const source=fs.readFileSync('index.html','utf8'),c={PromPageSettings:R,PromLineBreaks:require('../korean-line-breaks.js'),TextDecoder,Uint8Array,DataView,localStorage:{getItem(){return null}}};vm.createContext(c);
vm.runInContext([...source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)][2][1],c);vm.runInContext(source.slice(source.indexOf('function parseTagged('),source.indexOf('/* ---------- 워드')),c);vm.runInContext(source.slice(source.indexOf('const pw='),source.indexOf('// 프롬프터 대본(쪽)을 모바일용')),c);
const p=t=>({runs:[{t,hex:'000000'}],pb:false});c.input=[p('하나. 둘. 셋. 넷. 다섯. 여섯.'),p('직접 넣은 줄바꿈\n다음 줄입니다.')];
vm.runInContext('pageTemplate=0;pageRules=PromPageSettings.preset(1,3)',c);const fill=c.buildPrompter(c.input,3);assert(fill[0][0].map(r=>r.t).join('').includes('둘.'),'3줄 꽉 채움은 짧은 문장들을 같은 줄에 넣는다');
assert.equal(text(fill),c.input.map(p=>p.runs[0].t).join('').replace(/\s/g,''));const rows=fill.flat().map(l=>l.map(r=>r.t).join(''));assert(!rows.some(t=>t.includes('줄바꿈')&&t.includes('다음')),'직접 넣은 줄바꿈을 합치지 않는다');
for(const K of [3,4,5,6,7]){c.input=[p('1. 번호와 첫 단어는 같은 줄에서 이어지고 단어를 자르지 않습니다. 짧게. 함께 읽습니다.')];const out=c.buildPrompter(c.input,K);assert(!out.flat().some(l=>/^\d+\.?$/.test(l.map(r=>r.t).join(''))));assert.equal(text(out),c.input[0].runs[0].t.replace(/\s/g,''));}
console.log('PASS settings presets/custom rules, gap/hard breaks/arrows/merge/proverbs, 3-row word fill, manual newlines, source and numbering preservation');
// 기존 5·6·7줄 템플릿과 새 설정 기본값의 표시 줄·강조색·쪽 구성이 같아야 한다.
const fixture=[p('<오늘의 말씀>'),p('할렐루야!'),p(''),p('오늘도 사랑과 감사로 서로 도우며 끝까지 말씀을 기억하는 사람이 됩시다. 함께 걸어갑시다.'),p(''),p('잠언'),p('1. 첫 잠언의 말씀을 마음에 새깁니다.'),p('2. 다음 잠언도 정성껏 실천합시다.')];
const shown=pages=>JSON.parse(JSON.stringify(pages.map(pg=>pg.map(l=>l.map(r=>({t:r.t,c:r.c}))))));c.fixture=fixture;
for(const K of [5,6,7])for(const template of [1,2,3]){c.template=template;c.k=K;vm.runInContext('pageTemplate=template;pageRules=null',c);const legacy=shown(c.buildPrompter(fixture,K));vm.runInContext('pageRules=PromPageSettings.preset(template,k)',c);assert.deepEqual(shown(c.buildPrompter(fixture,K)),legacy,'기존 표시 구성 '+template+'/'+K);}
console.log('PASS all 5/6/7-row preset display layouts match legacy text/color/page boundaries');
for(const K of [3,4,5,6,7]){c.k=K;vm.runInContext('pageTemplate=0;pageRules=PromPageSettings.preset(2,k)',c);const a=c.buildPrompter(fixture,K);vm.runInContext('pageRules={...pageRules,arrows:false}',c);const b=c.buildPrompter(fixture,K);const body=pages=>JSON.stringify(pages.map(pg=>pg.map(l=>l.map(r=>r.t).join('').replace(/\s*>>$/,''))));assert.equal(body(a),body(b),'>> 표시는 쪽 나누기에 영향을 주지 않는다 '+K);}
console.log('PASS continuation toggle leaves paragraph page boundaries and body rows unchanged');
