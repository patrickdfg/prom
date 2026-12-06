// 이어지는 파란(하단 자막) 줄은 문단이 달라도 두 줄씩 한 자막으로 묶이고, 사이에 검은 글자가 끼면 묶이지 않는지 확인하는 시험
const assert=require('node:assert/strict');
global.window=global;global.CaptionContentRules=require('../content-rules.js');global.CaptionCore=require('../core.js');global.crypto=require('node:crypto').webcrypto;
global.document={currentScript:{src:'http://localhost/ppt/builder.js'},fonts:{load:async()=>{}},createElement:()=>({getContext:()=>({font:'',measureText:t=>({width:t.length*22})})})};require('../builder.js');
const R=CaptionContentRules,B=CaptionBuilder;
const blue=(text,paragraph)=>({text,paragraph,runs:[{text,hex:'0000FF'}]}),black=(text,paragraph)=>({text,paragraph,runs:[{text,hex:'000000'}]});
const mixed=(paragraph,...parts)=>({text:parts.map(p=>p[0]).join(''),paragraph,runs:parts.map(([text,hex])=>({text,hex}))});
const make=rows=>({lines:rows.map(r=>r.text),richLines:rows});
const blocks=rows=>R.automatic(make(rows)).blocks.filter(b=>b.layout==='caption');
const lines=b=>b.chars.map(c=>c.ch).join('').split('\n').filter(s=>s.trim());
// 1) 문단이 다른 파란 줄 둘 → 한 자막
let b=blocks([black('앞 설명입니다.',0),blue('말씀도 알고 열심히 하는데 잘 안되는 것은',1),blue('하나님과 성령의 뜻을 생각지 않고 행해서입니다.',2),black('뒤 설명입니다.',3)]);
assert.equal(b.length,1,'이어지는 파란 줄은 한 블록');assert.deepEqual(lines(b[0]),['말씀도 알고 열심히 하는데 잘 안되는 것은','하나님과 성령의 뜻을 생각지 않고 행해서입니다.']);
// 2) 사이에 검은 줄이 있으면 따로
b=blocks([blue('첫째 파란 줄입니다.',0),black('검은 줄이 끼어 있습니다.',1),blue('둘째 파란 줄입니다.',2)]);
assert.equal(b.length,2,'검은 줄이 끼면 묶지 않는다');
// 3) 파란 구간 뒤에 같은 줄의 검은 글자가 이어지면 묶지 않는다 (앞 서두 줄처럼)
b=blocks([black('앞 설명입니다.',0),mixed(1,['이번 주 주일에는 ','000000'],['‘설명을 잘하라.’','0000FF'],['라는 주제로','000000']),mixed(2,['“세밀하고 자세하게 설명해야 한다.”','0000FF'],['라는','000000'])]);
assert.equal(b.length,2,'같은 줄 안에 검은 글자가 이어지면 따로');
// 4) 같은 줄에서 앞에 검은 글자가 있어도, 파란 구간이 줄 끝까지 가고 다음 줄이 파란색으로 시작하면 묶는다
b=blocks([black('앞 설명입니다.',0),mixed(1,['그러나 ','000000'],['신령한 말씀, 영에 대한 것,','0000FF']),blue('영원한 세계에 대한 것은 끝이 없습니다.',2),black('뒤 설명입니다.',3)]);
assert.equal(b.length,1);assert.deepEqual(lines(b[0]),['신령한 말씀, 영에 대한 것,','영원한 세계에 대한 것은 끝이 없습니다.']);
// 5) 글자 위치는 원본 그대로이고 빠지는 글자가 없다
const rows=[black('앞 설명입니다.',0),blue('첫째 줄',1),blue('둘째 줄',2),black('뒤',3)],src=make(rows).lines.join('').normalize('NFKC').toLowerCase().replace(/[^가-힣a-z0-9]/g,'');
for(const blk of R.automatic(make(rows)).blocks)for(const ch of blk.chars)if(ch.end>ch.start)assert.equal(src.slice(ch.start,ch.end),ch.ch.normalize('NFKC').toLowerCase());
// 6) 자막 쪽 만들기: 둘이면 한 장(2줄), 셋이면 2줄+1줄
let specs=B.analyze(make([black('앞 설명입니다.',0),blue('첫째 줄입니다.',1),blue('둘째 줄입니다.',2),black('뒤 설명입니다.',3)]),{allText:true}).filter(s=>s.layout==='caption');
assert.equal(specs.length,1);assert.equal(specs[0].text.split('\n').length,2,'두 줄 자막 한 장');
specs=B.analyze(make([black('앞 설명입니다.',0),blue('첫째 줄입니다.',1),blue('둘째 줄입니다.',2),blue('셋째 줄입니다.',3),black('뒤 설명입니다.',4)]),{allText:true}).filter(s=>s.layout==='caption');
assert.equal(specs.length,2);assert.deepEqual(specs.map(s=>s.text.split('\n').length),[2,1],'세 줄은 2줄+1줄');
console.log('PASS adjacent blue lines bundle into two-line captions across paragraphs, black text in between or on the same line keeps them apart, exact offsets, 2+1 line pages');
