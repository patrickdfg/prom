// 번호가 붙은 파란 글씨가 전체 화면이 아니라 하단 자막으로 나오는지 확인하는 회귀 시험
const assert=require('node:assert/strict'),R=require('../content-rules.js');
const row=(text,paragraph,hex='000000')=>({text,paragraph,source:0,runs:[{text,hex}]}),project=rows=>({lines:rows.map(r=>r.text),richLines:rows});
const out=rows=>R.automatic(project(rows)).blocks.map(b=>[b.layout,b.chars.map(c=>c.ch).join('').trim()]),B='0000FF';
assert.deepEqual(out([row('*회개의 의미',0,B),row('1) 첫 항목이다.',1,B),row('검정 설명입니다.',2),row('2) 둘째 항목이다.',3,B),row('*회개의 이유',4,B),row('1) 하나다.',5,B),row('2) 둘이다.',6,B),row('이어지는 파란 줄이다.',7,B)]),
 [['caption','*회개의 의미'],['caption','1) 첫 항목이다.'],['caption','2) 둘째 항목이다.\n*회개의 이유'],['caption','1) 하나다.'],['caption','2) 둘이다.\n이어지는 파란 줄이다.']]);
assert.deepEqual(out([row('1. 검정 잠언이다.',0),row('2. 검정 잠언 둘이다.',1),row('파란 자막이다.',2,B)]).map(x=>x[0]),['proverb','proverb','caption']);
assert.deepEqual(out([row('<잠언>',0),row('1. 파란 잠언이다.',1,B),row('2. 파란 잠언 둘이다.',2,B)]).map(x=>x[0]),['caption','caption']);
assert.deepEqual(out([row('1. 파란 새벽 잠언이다.',0,B),row('2. 파란 새벽 잠언 둘이다.',1,B)]).map(x=>x[0]),['caption','caption']);
assert.deepEqual(out([row('1. 파란 첫째다.',0,B),row('2. 검정 둘째다.',1),row('3. 검정 셋째다.',2)]).map(x=>x[0]),['caption','proverb','proverb']);
assert.deepEqual(out([row('<잠언>',0),row('1. 검정 잠언이다.',1),row('파란 자막이다.',2,B),row('2. 검정 잠언 둘이다.',3)]).map(x=>x[0]),['proverb','caption','proverb']);
console.log('PASS 파란 글씨는 번호·잠언 제목과 관계없이 하단 자막, 검정 번호는 전체 화면');
