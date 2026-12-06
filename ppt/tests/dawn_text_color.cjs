// 새벽 기본 템플릿의 하단 자막과 잠언 글자색이 검정이고, 고치지 않은 기본 템플릿이 새 것으로 바뀌도록 버전이 올랐는지 확인하는 시험
const assert=require('node:assert/strict'),fs=require('node:fs');
const dawn=JSON.parse(fs.readFileSync(__dirname+'/../templates/dawn.json','utf8'));
const runs=o=>Array.isArray(o)?o.flatMap(runs):o&&typeof o==='object'?[...(Array.isArray(o.runs)?o.runs:[]),...Object.values(o).flatMap(runs)]:[];
for(const key of ['caption','proverb']){
 const colors=[...new Set(runs(dawn.design.layouts[key]).map(r=>r.color))];
 assert.deepEqual(colors,['#000000'],key+' 글자색은 검정');
}
// 다른 레이아웃의 글자색은 그대로(말씀·성경 구절 등은 원래 검정, 표지의 금색 제목은 유지)
assert(runs(dawn.design.layouts.cover).some(r=>r.color==='#8D612F'),'표지 제목색은 그대로');
const source=fs.readFileSync(__dirname+'/../builtin-templates.js','utf8');
assert(/\{id:'builtin-dawn',file:'dawn\.json',version:(\d+)\}/.test(source)&&Number(source.match(/id:'builtin-dawn',file:'dawn\.json',version:(\d+)/)[1])>=6,'새벽 템플릿 버전을 올려 기존 기본 템플릿이 새 색으로 바뀐다');
console.log('PASS dawn caption and proverb text are black, other layout colors kept, built-in dawn version bumped');
