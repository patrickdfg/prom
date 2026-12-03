/* Populate the existing dawn cover from this manuscript, without changing a saved template. */
(function(root){
'use strict';
const copy=x=>structuredClone(x),text=sh=>(sh.paragraphs||[]).map(p=>(p.runs||[]).map(r=>r.text||'').join('')).join('\n');
function isDawn(record){return [record?.id,record?.copiedFrom].includes('builtin-dawn')||/새벽/.test(record?.name||'');}
function weekday(value){
 const s=String(value||'');
 const day=s.match(/([월화수목금토일])요일|[（(]([월화수목금토일])[)）]/);
 if(day)return '일월화수목금토'.indexOf(day[1]||day[2]);
 const m=s.match(/(20\d{2})\s*(?:년|[./-])\s*(\d{1,2})\s*(?:월|[./-])\s*(\d{1,2})\s*일?/)||s.match(/^(?:[^\d]*)(\d{2})(\d{2})(\d{2})(?=\D|$)/);
 if(!m)return null;
 const y=Number(m[1])+(m[1].length===2?2000:0),mo=Number(m[2]),d=Number(m[3]),date=new Date(Date.UTC(y,mo-1,d));
 return date.getUTCFullYear()===y&&date.getUTCMonth()===mo-1&&date.getUTCDate()===d?date.getUTCDay():null;
}
function topics(project,options={}){
 const rows=(project.lines||[]).map(s=>String(s).trim()),header=rows.slice(0,5).find(s=>/새벽/.test(s))||'';
 const day=[options.date,header,project.scriptName||project.name].map(weekday).find(d=>d!==null)??null;
 const intro=rows.slice(0,40).join('\n'),quotes=[...intro.matchAll(/‘[^’]*’|“[^”]*”|'[^']*'|"[^"]*"|「[^」]*」|『[^』]*』/g)];
 const markers=[...intro.matchAll(/(?:주일|수요(?:일)?)(?:\s*(?:예배|말씀|설교))?(?=\s*(?:에는|에|은|는|의|제목|주제|[:：‘“'"「『])|\s*\n)/g)].filter(m=>!quotes.some(q=>m.index>q.index&&m.index<q.index+q[0].length));
 const find=kind=>{
  const at=markers.findIndex(m=>(kind==='sunday'?/주일/:/수요/).test(m[0]));if(at<0)return [];
  const marker=markers[at],end=markers[at+1]?.index??intro.length;
  let section=intro.slice(marker.index+marker[0].length,end);
  const finish=section.match(/(?:말씀(?:해|하|을)|전해|전하)[\s\S]*?(?:습니다|셨다|했다|하였다)[.!。]?/);
  if(finish)section=section.slice(0,finish.index+finish[0].length);
  else section=section.split('\n').slice(0,5).join('\n');
  const label=section.match(/^\s*(?:의\s*)?(?:말씀\s*)?(?:제목|주제)?\s*[:：]\s*([^\n]+)/);
  if(label)return [label[1].trim()];
  const quoted=[...section.matchAll(/‘([^’]+)’|“([^”]+)”|'([^']+)'|"([^"]+)"|「([^」]+)」|『([^』]+)』/g)].map(m=>m.slice(1).find(Boolean).replace(/\s+/g,' ').trim());
  return [...new Set(quoted)];
 };
 const sunday=find('sunday'),wednesday=find('wednesday'),includeWednesday=day===null?wednesday.length>0:![1,2,3].includes(day);
 return {day,sunday,wednesday:includeWednesday?wednesday:[],includeWednesday};
}
function slot(slide){
 const shapes=(slide?.shapes||[]).filter(s=>s.type==='text'),title=shapes.find(s=>/새벽\s*(?:예배|기도|말씀)/.test(text(s)));
 if(!title)return null;
 return shapes.find(s=>s.dawnSermonTitles)||shapes.find(s=>/기도로\s*준비|\{\{말씀제목\}\}/.test(text(s)))||shapes.filter(s=>s!==title&&s.y>=title.y+title.h*.7&&s.w>title.w*.5).sort((a,b)=>b.w-a.w)[0]||null;
}
async function fill(shape,lines){
 const p=copy(shape.paragraphs?.[0]||{align:'center',runs:[]}),run=copy(p.runs?.find(r=>r.size)||p.runs?.[0]||{font:'Malgun Gothic',size:48,bold:true,color:'#FFFFFF'});
 const size=run.size||p.defaultSize||48;
 shape.paragraphs=lines.map(line=>({...copy(p),runs:[{...copy(run),text:line}],defaultSize:size}));
 shape.wrap=true;shape.pptxText=false;shape.dawnSermonTitles=true;
 // Fit editable text into the original box using the same font and line height as the preview.
 // The measured size is stored, so PowerPoint and the browser use the same fitted typography.
 if(!root.document)return;
 const font=String(run.font||'Malgun Gothic').replace(/["\\]/g,''),maru=/마루\s*부리|maru\s*buri/i.test(font),family=maru?'"'+font+'", "PROM MaruBuri", serif':'"'+font+'", "Malgun Gothic", serif',weight=maru?(/굵은|bold/i.test(font)&&!/semi/i.test(font)?700:/중간|semi/i.test(font)?600:/아주|extra/i.test(font)?200:/가는|light/i.test(font)?300:run.bold?700:400):run.bold?700:400;
 await document.fonts?.load(`${weight} ${size}px ${maru?'"PROM MaruBuri"':'"'+font+'"'}`).catch(()=>{});
 const el=document.createElement('div'),pad=shape.padding||[0,0,0,0],w=Math.max(1,shape.w-pad[1]-pad[3]),h=Math.max(1,shape.h-pad[0]-pad[2]);
 Object.assign(el.style,{position:'fixed',left:'-10000px',top:'0',width:w+'px',whiteSpace:'pre-wrap',overflowWrap:'normal',fontFamily:family,fontWeight:String(weight),fontStyle:run.italic?'italic':'normal',letterSpacing:(run.spacing||0)+'px',padding:'0',margin:'0'});
 for(const line of lines){const row=document.createElement('div');row.textContent=line;row.style.margin='0';row.style.paddingLeft=(p.marginLeft||0)+'px';row.style.paddingRight=(p.marginRight||0)+'px';row.style.textIndent=(p.indent||0)+'px';el.append(row);}
 document.body.append(el);
 try{
  let fitted=size;
  for(let i=0;i<6;i++){
   el.style.fontSize=fitted+'px';el.style.lineHeight=p.lineSpacing?.unit==='px'?p.lineSpacing.value*(fitted/size)+'px':String(p.lineSpacing?.value||1.2);
   const ratio=Math.min(1,w/Math.max(w,el.scrollWidth),h/Math.max(1,el.getBoundingClientRect().height));
   if(ratio>.995)break;fitted*=Math.max(.1,ratio)*.98;
  }
  if(fitted<size)for(const para of shape.paragraphs){para.defaultSize=fitted;for(const r of para.runs)r.size=fitted;if(para.lineSpacing?.unit==='px')para.lineSpacing.value*=fitted/size;}
 }finally{el.remove();}
}
async function apply(result,project,record,options={}){
 if(!isDawn(record))return result;
 const data=topics(project,options),lines=[];
 if(data.sunday.length)lines.push('주일말씀 · '+data.sunday.join(' / '));
 if(data.wednesday.length)lines.push('수요말씀 · '+data.wednesday.join(' / '));
 const missing=[!data.sunday.length?'주일말씀 제목':'',data.includeWednesday&&!data.wednesday.length?'수요말씀 제목':''].filter(Boolean);
 if(!lines.length)return {...result,summary:(result.summary||'')+' · 원고에서 '+missing.join('·')+'을 찾지 못했습니다. 표지를 확인해 주세요.'};
 const slide=result.slides[0],target=slot(slide);
 if(!target)return {...result,summary:(result.summary||'')+' · 첫 장의 새벽예배 말씀 제목 글상자를 찾지 못했습니다. 표지를 확인해 주세요.'};
 await fill(target,lines);
 return {...result,dawnTopics:data,summary:(result.summary||'')+' · 표지 '+(data.wednesday.length?'주일·수요말씀':'주일말씀')+' 제목 자동 적용'+(missing.length?' ('+missing.join('·')+' 미확인)':'')};
}
const api={isDawn,topics,apply};if(typeof module==='object'&&module.exports)module.exports=api;else root.MakeDawnCover=api;
})(typeof window==='object'?window:globalThis);
