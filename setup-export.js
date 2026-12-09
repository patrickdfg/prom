/* Export a prepared manuscript without opening it or replacing the current workspace. */
(()=>{
'use strict';
const hwpx=$('setupSaveHwpx'),pptx=$('setupSavePptx');let busy=false;
function sync(){hwpx.disabled=pptx.disabled=busy||$('start').disabled;}
new MutationObserver(sync).observe($('start'),{attributes:true,attributeFilter:['disabled']});sync();
function prepare(){
 const file=$('fileTab').getAttribute('aria-selected')==='true',r=file?pending:{pages:parseTxt($('paste').value.trim()),name:'붙여 넣은 원고'};
 if(!r)throw Error('원고 파일을 고르거나 글을 붙여 넣으세요.');
 // Pagination helpers use these synchronous settings. Restore them before any async work or UI event.
 const old={LINES,MOBILE,MFS,MAXW,TARGET,MOBILE_LINES,pageTemplate,pageRules};
 try{
  let pages=structuredClone(r.pages),theme=$('theme').value;
  if(r.original){setMode(false);LINES=Math.max(5,...pages.map(p=>p.length));pageTemplate=1;pageRules=null;}
  else if(r.preserve==='saved'){
   if(+r.mobile>=MFS_MIN&&+r.mobile<=MFS_MAX)MFS=+r.mobile;
   setMode(r.mobile);LINES=r.lines;pageTemplate=[0,2,3].includes(r.template)?r.template:1;pageRules=PromPageSettings.normalize(r.pageSettings);
   if(!r.mobile&&!pageRules&&pageTemplate===1)pages=refillPages(dropLegacyMarks(pages),LINES);
  }else if(r.preserve){
   setMode(false);LINES=r.lines;
   if(r.preserve==='hwpx')theme=r.bg?'cloud':r.dark?'dark':'white';
   pageTemplate=r.asis?chosenTemplate():[0,2,3].includes(r.template)?r.template:1;pageRules=r.asis?null:PromPageSettings.normalize(r.pageSettings);
   if(!(r.preserve==='html'||r.asis||r.keepPages||pageTemplate!==1))pages=refillPages(dropLegacyMarks(pages),LINES);
  }else{
   pageTemplate=chosenTemplate();pageRules=readPageSettings();
   if($('skipParen').checked)pages=stripParen(pages);
   setMode(chosenMode()==='m');LINES=chosenLines();pages=prepareStartPages(pages,LINES);
  }
  pages=pages.filter(hasText).map(pg=>pg.slice(0,r.original?pg.length:LINES));
  if(!pages.length)throw Error('저장할 원고 내용이 없습니다.');
  const font=r.preserve==='saved'&&typeof r.meta?.font==='string'?r.meta.font:$('fontPick').value;
  return {pages,count:LINES,template:pageTemplate,pageSettings:structuredClone(pageRules),theme,bg:r.bg||null,fontName:font||($('page').classList.contains('fallback')?'Malgun Gothic':'HY견고딕'),title:r.name.replace(/\.[^.]+$/,'').replace(/_프롬프터$/,'')||'원고'};
 }finally{({LINES,MOBILE,MFS,MAXW,TARGET,MOBILE_LINES,pageTemplate,pageRules}=old);}
}
async function save(kind){
 if(busy||$('start').disabled)return;
 const button=kind==='hwpx'?hwpx:pptx,labelNode=button.querySelector('.setup-save-label')||button,label=labelNode.textContent;
 busy=true;sync();labelNode.textContent='저장 중…';button.setAttribute('aria-busy','true');
 try{const prepared=prepare();if(kind==='hwpx')await saveHwpx(undefined,prepared);else await savePptx(prepared);}
 catch(e){toast('파일 저장에 실패했습니다: '+(e.message||e),6000);}
 finally{busy=false;labelNode.textContent=label;button.removeAttribute('aria-busy');sync();}
}
hwpx.onclick=()=>save('hwpx');pptx.onclick=()=>save('pptx');
})();
