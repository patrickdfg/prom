// 템플릿별 원고 배치 설정과 사용자 지정 쪽 나누기를 관리한다.
(function(root){
'use strict';
const preset=(template,lines=5)=>({version:1,mode:template===2?'paragraph':template===3?'proverbs':'continuous',wrap:lines===3?'fill':'meaning',arrows:template===2,gap:false,keepBreaks:template!==3,mergeShort:template===2});
function normalize(value){
 if(!value||typeof value!=='object')return null;
 if(!['continuous','paragraph','proverbs'].includes(value.mode)||!['meaning','fill'].includes(value.wrap))return null;
 return {version:1,mode:value.mode,wrap:value.wrap,arrows:value.arrows===true,gap:value.gap===true,keepBreaks:value.keepBreaks===true,mergeShort:value.mode==='paragraph'&&value.mergeShort===true};
}
const same=(a,b)=>JSON.stringify(normalize(a))===JSON.stringify(normalize(b));
function paginate(lines,count,settings){
 const rules=normalize(settings),groups=[];let group=null,previous=null;
 for(const line of lines){
  const hard=!!(line.greetingBreak||rules.keepBreaks&&line.brk||rules.mode==='proverbs'&&line.runs.some(r=>r.dawnStart));
  const boundary=previous&&rules.mode==='paragraph'&&line.paragraphId!==previous.paragraphId;
  if(!group||hard||boundary){group={rows:[],hard};groups.push(group)}
  group.rows.push(line);previous=line;
 }
 const pages=[];let page=[],last=null;
 const flush=continued=>{
  if(!page.length)return;
  if(continued&&rules.arrows)page[page.length-1].push({t:' >>',c:'k'});
  if(rules.mode==='paragraph')while(page.length<count)page.push([]);
  pages.push(page);page=[];
 };
 for(const g of groups){
  const gap=rules.gap&&page.length&&last&&g.rows[0].paragraphId!==last.paragraphId?1:0;
  if(page.length&&(g.hard||rules.mode==='paragraph'&&(!rules.mergeShort||page.length+gap+g.rows.length>count)))flush(false);
  for(const line of g.rows){
   const separate=rules.gap&&last&&line.paragraphId!==last.paragraphId;
   if(page.length+(page.length&&separate?1:0)>=count)flush(true);
   if(page.length&&separate)page.push([]);
   const runs=line.runs.map((r,i)=>({...r,...(i===0&&last&&line.paragraphId!==last.paragraphId?{paragraphStart:true}:{})}));
   page.push(runs);last=line;
  }
 }
 flush(false);return pages;
}
const api={preset,normalize,same,paginate};if(typeof module==='object'&&module.exports)module.exports=api;else root.PromPageSettings=api;
})(typeof window==='object'?window:globalThis);
