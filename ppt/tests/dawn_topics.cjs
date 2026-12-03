const assert=require('node:assert/strict'),D=require('../../make/dawn-cover.js'),R=require('../content-rules.js');
const lines=['<2026년 12월 3일 목요일 새벽말씀>','이번 주 주일에는','‘첫째 제목.’라는 주제로','‘둘째 제목과 부제’에 대해','깊이 말씀해 주셨습니다.','이어서 수요일에는 ‘수요 제목’이라는 주제로 말씀해 주셨습니다.','성령님은 “다른 본문”이라고 말씀하셨습니다.'];
for(const [i,day] of ['월','화','수','목','금','토','일'].entries()){
 const p={lines:[`<2026년 12월 ${i+1}일 ${day}요일 새벽말씀>`,...lines.slice(1)]};
 const t=D.topics(p);assert.deepEqual(t.sunday,['첫째 제목.','둘째 제목과 부제']);assert.deepEqual(t.wednesday,i<3?[]:['수요 제목']);
}
assert.deepEqual(D.topics({lines,scriptName:'261201 화요일 새벽.hwp'}).wednesday,['수요 제목'],'manuscript heading takes precedence over filename');
assert.deepEqual(D.topics({lines:lines.slice(1),scriptName:'261202 새벽.hwp'}).wednesday,[],'date in filename identifies Wednesday');
assert.deepEqual(D.topics({lines:lines.slice(1),scriptName:'261203 새벽.hwp'}).wednesday,['수요 제목']);
assert.deepEqual(D.topics({lines},{date:'2026-12-02'}).wednesday,[],'explicit service date wins');
assert.deepEqual(D.topics({lines:['<2026년 12월 1일 화요일 새벽말씀>','주일 말씀 제목: 사랑과 실천','수요말씀 제목: 지혜']}).sunday,['사랑과 실천']);
assert.deepEqual(D.topics({lines:['<2026년 12월 3일 목요일 새벽말씀>','본문에 주일이 나옵니다.','본문입니다.']}).sunday,[]);
const scene={width:1920,height:1080,background:'#123456',shapes:[{type:'image',src:'unchanged',x:0,y:0,w:1920,h:1080},{type:'text',x:500,y:250,w:800,h:250,paragraphs:[{runs:[{text:'새벽예배',size:138}]}]},{type:'text',x:550,y:640,w:756,h:180,paragraphs:[{align:'center',runs:[{text:'예전 고정 문구',font:'내 글꼴',size:48,color:'#fff'}]}]}]};
(async()=>{
 const record={id:'personal',name:'상문 새벽',fixedSlides:[{before:0,slide:scene}]},before=JSON.stringify(record),out={slides:[structuredClone(scene)],links:[{status:'unlinked'}]};
 await D.apply(out,{lines},record);assert.equal(JSON.stringify(record),before);
 assert.deepEqual(out.slides[0].shapes.slice(0,2),scene.shapes.slice(0,2));const target=out.slides[0].shapes[2];
 assert.deepEqual([target.x,target.y,target.w,target.h],[550,640,756,180]);assert.equal(target.paragraphs[0].runs[0].font,'내 글꼴');assert.match(target.paragraphs[0].runs[0].text,/주일말씀.*첫째 제목.*둘째 제목/);assert.match(target.paragraphs[1].runs[0].text,/수요말씀.*수요 제목/);
 const sunday={id:'builtin-sunday',name:'주일설교'},untouched={slides:[structuredClone(scene)]};assert.equal(await D.apply(untouched,{lines},sunday),untouched);assert.deepEqual(untouched.slides[0],scene);
 const missing={slides:[structuredClone(scene)]};await D.apply(missing,{lines:['<2026년 12월 1일 화요일 새벽말씀>','말씀입니다.']},record);assert.deepEqual(missing.slides[0],scene);
 // A dated, explicit proverb section owns all paragraphs up to the next item/closing cue.
 const rows=[['<2026년 12월 3일 목요일 새벽 잠언>',0],['1. 첫 문장이 끝납니다.',1],['다음 문단도 첫째 항목입니다.',3],['2. 다음 번호는 새 항목입니다.',4],['문단을 나눠도 이어집니다.',6],['기도: 마무리 기도입니다.',7],['이 문장은 잠언이 아닙니다.',8]];
 const p={lines:rows.map(r=>r[0]),richLines:rows.map(([text,paragraph])=>({text,paragraph,runs:[{text,hex:'000000'}]}))},b=R.automatic(p).blocks;
 assert.equal(b.length,2);assert.equal(b[0].layout,'proverb');assert.match(b[0].chars.map(c=>c.ch).join(''),/다음 문단도/);assert.match(b[1].chars.map(c=>c.ch).join(''),/문단을 나눠도/);assert(!b.some(b=>b.chars.map(c=>c.ch).join('').includes('잠언이 아닙니다')));
 const source=p.lines.join('').normalize('NFKC').toLowerCase().replace(/[^가-힣a-z0-9]/g,'');for(const block of b)for(const ch of block.chars)if(ch.end>ch.start)assert.equal(source.slice(ch.start,ch.end),ch.ch.normalize('NFKC').toLowerCase().replace(/[^가-힣a-z0-9]/g,''));
 // Without a proverb heading, ordinary completed numbered paragraphs still end at their own boundary.
 const generic={lines:p.lines.slice(1,3),richLines:p.richLines.slice(1,3)};assert(!R.numbered(generic)[0].chars.map(c=>c.ch).join('').includes('다음 문단도'));
 console.log('PASS dawn topics by all seven weekdays/header/filename/override, cover geometry/artwork/font/template preservation, missing-title guard, full explicit proverb paragraphs and exact offsets');
})().catch(e=>{console.error(e);process.exitCode=1});
