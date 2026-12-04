// 새벽 템플릿의 설명 연속 배치와 잠언별 쪽 경계 및 원문 보존을 확인한다.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('index.html','utf8'),c={PromLineBreaks:require('../korean-line-breaks.js'),TextDecoder,Uint8Array,DataView,localStorage:{getItem(){return null}}};vm.createContext(c);
vm.runInContext([...source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)][2][1],c);
vm.runInContext(source.slice(source.indexOf('function parseTagged('),source.indexOf('/* ---------- 워드')),c);
vm.runInContext(source.slice(source.indexOf('const pw='),source.indexOf('// 프롬프터 대본(쪽)을 모바일용')),c);
vm.runInContext('pageTemplate=3',c);
const p=(t,extra={})=>({runs:[{t,hex:'000000'}],pb:false,...extra}),sent=(n,word)=>Array.from({length:n},(_,i)=>word+(i+1)+'번째 말씀입니다.').join(' '),text=pg=>pg.flat().map(r=>r.t).join(''),compact=t=>t.replace(/\s/g,'');
for(const K of [3,4,5,6,7]){
 const intro=[p('할렐루야!'),p(''),p(sent(3,'설명가')),p(''),p(sent(4,'설명나'),{pb:true})];
 const items=[p('1. 첫잠언입니다.'),p(''),p('2. '+sent(K+2,'긴잠언')),p('이어지는 잠언의 설명입니다.'),p(''),p('3. 마지막잠언입니다.')];
 for(const title of [[],[p('<잠언>'),p('')]]){
 const raw=[...intro,...title,...items],before=JSON.stringify(raw),pages=c.buildPrompter(raw,K),strings=pages.map(text);
 const first=strings.findIndex(t=>t.includes('첫잠언'));
 assert(first>0);assert(pages.slice(0,first-1).every(pg=>pg.length===K),'설명 문단과 원고 쪽 경계로 빈 쪽을 만들지 않는다');
 const second=strings.findIndex(t=>t.includes('긴잠언1')),third=strings.findIndex(t=>t.includes('마지막잠언'));
 assert.equal(second,first+1,'서로 다른 짧은 잠언을 한 쪽에 섞지 않는다');if(K>=5)assert.equal(third,second+2,'긴 잠언은 두 쪽으로 이어진다');else assert(third>=second+2,'좁은 3·4줄 원고의 긴 잠언은 원문을 보존해 다음 쪽으로 이어진다');
 assert(pages.every(pg=>pg.length<=K));assert(pages.every(pg=>pg.length&&pg[0].some(r=>r.t.trim())));
 assert(!strings.some(t=>t.includes('>>')));assert.equal(compact(strings.join('')),compact(raw.map(q=>q.runs.map(r=>r.t).join('')).join('')));assert.equal(JSON.stringify(raw),before);
 }
 const auto=[...intro,p('첫자동잠언',{num:'1.'}),p('둘째자동잠언',{num:'2.'})];assert.equal(c.buildPrompter(auto,K).filter(pg=>/자동잠언/.test(text(pg))).length,2);
 const plain=[...intro,p('잠언'),p(''),p('번호없는첫잠언입니다.'),p(''),p('번호없는둘째잠언입니다.')];const ps=c.buildPrompter(plain,K);assert.equal(ps.filter(pg=>/번호없는/.test(text(pg))).length,2);
 const ordinary=c.buildPrompter(intro,K);assert(ordinary.slice(0,-1).every(pg=>pg.length===K),'잠언 없는 원고는 설명을 연속 배치');
}
vm.runInContext('MOBILE=true;MAXW=10.5;TARGET=8',c);assert(c.buildPrompter([p('할렐루야!'),p('1. 첫잠언'),p('2. 둘째잠언')],5).length===3,'모바일도 잠언 쪽 경계 유지');
console.log('PASS dawn intro continuous, numbered/unnumbered/automatic items isolated, long item two pages, 3/4/5/6/7 lines/mobile, source preservation');

