// 한글에서 편집 가능한 원고 문서. 한/글 2024로 만든 빈 문서의 표준 패키지에서 시작한다.
window.PromHwpx=(()=>{
'use strict';
const TEMPLATE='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';
const HH='http://www.hancom.co.kr/hwpml/2011/head',HP='http://www.hancom.co.kr/hwpml/2011/paragraph',HC='http://www.hancom.co.kr/hwpml/2011/core',OPF='http://www.idpf.org/2007/opf/';
const parse=s=>new DOMParser().parseFromString(s,'application/xml');
const serialize=doc=>'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+new XMLSerializer().serializeToString(doc.documentElement);
const all=(node,ns,name)=>Array.from(node.getElementsByTagNameNS(ns,name));
const element=(doc,ns,name,attrs={})=>{const e=doc.createElementNS(ns,name);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,String(v));return e;};
const nextId=table=>Math.max(-1,...Array.from(table.children,e=>+e.getAttribute('id')))+1;
async function create(pages,{count=5,dark=true,title='프롬프터',fontName='Malgun Gothic',backgroundJpeg='',template=1,pageSettings=null}={}){
 const zip=await JSZip.loadAsync(TEMPLATE,{base64:true}),header=parse(await zip.file('Contents/header.xml').async('string')),section=parse(await zip.file('Contents/section0.xml').async('string'));
 const chars=all(header,HH,'charProperties')[0],paras=all(header,HH,'paraProperties')[0],styles=all(header,HH,'styles')[0],borders=all(header,HH,'borderFills')[0];
 const rows=Math.max(count,...pages.map(p=>p.length)),height=33449,width=59528,bottom=Math.round(height*(rows===7?.1339:rows===6?.0882:.0424)),margin=2835,pitch=Math.floor((height-margin-bottom)/rows),size=Math.round(3200*5/rows);
 const colors={k:dark?'#FFFFFF':'#000000',b:dark?'#FFFF00':'#0000FF',r:'#FF0000',n:'#FF0000'},ids={};
 for(const face of all(header,HH,'fontface')){const font=all(face,HH,'font').find(f=>f.getAttribute('id')==='0');if(font)font.setAttribute('face',fontName);}
 const hexOf=r=>/^#[0-9a-f]{6}$/i.test(r&&r.hex||'')?r.hex.toLowerCase():'';
 const extra=[...new Set(pages.flat(2).map(hexOf).filter(Boolean))];      // 직접 고른 색마다 글자 모양을 하나씩 더 만든다
 for(const c of ['k','b','r','n',...extra]){
  const ch=chars.firstElementChild.cloneNode(true),id=nextId(chars);ids[c]=id;
  ch.setAttribute('id',id);ch.setAttribute('height',Math.round(size*(c==='n'?.6:1)));ch.setAttribute('textColor',colors[c]||c.toUpperCase());
  for(const attr of ['hangul','latin','hanja','japanese','other','symbol','user'])all(ch,HH,'fontRef')[0].setAttribute(attr,'0');
  ch.insertBefore(element(header,HH,'hh:bold'),all(ch,HH,'underline')[0]);chars.appendChild(ch);
  styles.appendChild(element(header,HH,'hh:style',{id:nextId(styles),type:'CHAR',name:'PROM:'+c,engName:'PROM:'+c,paraPrIDRef:'0',charPrIDRef:id,nextStyleIDRef:'0',langID:'1042',lockForm:'0'}));
 }
 const para=paras.firstElementChild.cloneNode(true),paraId=nextId(paras);para.setAttribute('id',paraId);para.setAttribute('snapToGrid','0');
 all(para,HH,'align')[0].setAttribute('horizontal','CENTER');
 for(const spacing of all(para,HH,'lineSpacing')){spacing.setAttribute('type','FIXED');spacing.setAttribute('value',pitch);spacing.setAttribute('unit','HWPUNIT');}
 paras.appendChild(para);
 const styleId=nextId(styles);styles.appendChild(element(header,HH,'hh:style',{id:styleId,type:'PARA',name:'PROM '+rows+'줄',engName:'PROM '+rows+' rows',paraPrIDRef:paraId,charPrIDRef:ids.k,nextStyleIDRef:styleId,langID:'1042',lockForm:'0'}));
 const startStyleId=nextId(styles);styles.appendChild(element(header,HH,'hh:style',{id:startStyleId,type:'PARA',name:'PROM paragraph start',engName:'PROM paragraph start',paraPrIDRef:paraId,charPrIDRef:ids.k,nextStyleIDRef:styleId,langID:'1042',lockForm:'0'}));
 if(template===0||template===2||template===3)styles.appendChild(element(header,HH,'hh:style',{id:nextId(styles),type:'PARA',name:'PROM template '+template,engName:'PROM template '+template,paraPrIDRef:paraId,charPrIDRef:ids.k,nextStyleIDRef:styleId,langID:'1042',lockForm:'0'}));      // 템플릿2(문단별 쪽)로 만든 원고 표시
 const settings=window.PromPageSettings?.normalize(pageSettings);
 const dawnStyleId=nextId(styles);if(template===3||settings?.mode==='proverbs')styles.appendChild(element(header,HH,'hh:style',{id:dawnStyleId,type:'PARA',name:'PROM dawn start',engName:'PROM dawn start',paraPrIDRef:paraId,charPrIDRef:ids.k,nextStyleIDRef:styleId,langID:'1042',lockForm:'0'}));
 const border=borders.firstElementChild.cloneNode(true),borderId=nextId(borders);border.setAttribute('id',borderId);
 const fill=element(header,HC,'hc:fillBrush');
 if(backgroundJpeg){const brush=element(header,HC,'hc:imgBrush',{mode:'TOTAL'});brush.appendChild(element(header,HC,'hc:img',{binaryItemIDRef:'promBackground',bright:'0',contrast:'0',effect:'REAL_PIC',alpha:'0'}));fill.appendChild(brush);zip.file('BinData/prom-background.jpg',backgroundJpeg,{base64:true});}
 else fill.appendChild(element(header,HC,'hc:winBrush',{faceColor:dark?'#000000':'#FFFFFF',hatchColor:'#000000',alpha:'0'}));
 border.appendChild(fill);borders.appendChild(border);
 for(const table of [chars,paras,styles,borders])table.setAttribute('itemCnt',table.children.length);
 const secPr=all(section,HP,'secPr')[0].cloneNode(true),colPr=all(section,HP,'ctrl')[0].cloneNode(true),pagePr=all(secPr,HP,'pagePr')[0];
 pagePr.setAttribute('width',width);pagePr.setAttribute('height',height);pagePr.setAttribute('landscape','WIDELY');
 const pageMargin=all(pagePr,HP,'margin')[0];for(const[k,v]of Object.entries({left:1417,right:1417,top:margin,bottom,header:0,footer:0,gutter:0}))pageMargin.setAttribute(k,v);
 for(const pageFill of all(secPr,HP,'pageBorderFill')){pageFill.setAttribute('borderFillIDRef',borderId);const offset=all(pageFill,HP,'offset')[0];for(const side of ['left','right','top','bottom'])offset.setAttribute(side,'0');}
 section.documentElement.replaceChildren();let id=0;
 pages.forEach((page,pi)=>{for(let li=0;li<rows;li++){
  const p=element(section,HP,'hp:p',{id:id++,paraPrIDRef:paraId,styleIDRef:(template===3||settings?.mode==='proverbs')&&page[li]?.[0]?.dawnStart?dawnStyleId:page[li]?.[0]?.paragraphStart?startStyleId:styleId,pageBreak:pi>0&&li===0?'1':'0',columnBreak:'0',merged:'0'});
  if(pi===0&&li===0){const r=element(section,HP,'hp:run',{charPrIDRef:ids.k});r.append(secPr,colPr);p.appendChild(r);}
  const runs=(page[li]||[]).filter(r=>r&&r.t);
  for(const r of runs.length?runs:[{t:'',c:'k'}]){
   const run=element(section,HP,'hp:run',{charPrIDRef:ids[hexOf(r)||r.c]??ids.k}),t=element(section,HP,'hp:t');t.textContent=r.t;run.appendChild(t);p.appendChild(run);
  }
  section.documentElement.appendChild(p);
 }});
 const content=parse(await zip.file('Contents/content.hpf').async('string'));all(content,OPF,'title')[0].textContent=title;
 if(settings){const meta=element(content,OPF,'opf:meta',{name:'PROMPageSettings'});meta.textContent=JSON.stringify(settings);all(content,OPF,'metadata')[0].appendChild(meta);}
 if(backgroundJpeg)all(content,OPF,'manifest')[0].appendChild(element(content,OPF,'opf:item',{id:'promBackground',href:'BinData/prom-background.jpg','media-type':'image/jpeg',isEmbeded:'1'}));
 for(const meta of all(content,OPF,'meta'))if(['CreatedDate','ModifiedDate'].includes(meta.getAttribute('name')))meta.textContent=new Date().toISOString();
 zip.file('Contents/header.xml',serialize(header));zip.file('Contents/section0.xml',serialize(section));zip.file('Contents/content.hpf',serialize(content));
 zip.file('Preview/PrvText.txt',pages.map(p=>p.map(l=>l.map(r=>r.t).join('')).join('\r\n')).join('\r\n\f\r\n'));
 zip.file('mimetype','application/hwp+zip',{compression:'STORE'});
 return zip.generateAsync({type:'blob',mimeType:'application/hwp+zip',compression:'DEFLATE'});
}
async function read(zip,headerText){
 const header=parse(headerText),styles=all(header,HH,'style'),marker=styles.map(s=>s.getAttribute('name')||'').map(s=>/^PROM (\d+)줄$/.exec(s)).find(Boolean);
 if(!marker)return null;
 const count=+marker[1];if(count<3||count>60)return null;
 const startStyle=styles.find(s=>s.getAttribute('name')==='PROM paragraph start')?.getAttribute('id');
 const dawnStyle=styles.find(s=>s.getAttribute('name')==='PROM dawn start')?.getAttribute('id');
 const kinds={},shapes=Object.fromEntries(all(header,HH,'charPr').map(e=>[e.getAttribute('id'),e]));
 for(const style of styles){const m=/^PROM:([kbrn]|#[0-9a-fA-F]{6})$/.exec(style.getAttribute('name')||'');if(m)kinds[style.getAttribute('charPrIDRef')]=m[1];}
 const body=Object.keys(kinds).find(id=>kinds[id]==='k'),dark=shapes[body]?.getAttribute('textColor').toUpperCase()==='#FFFFFF';
 const text=node=>Array.from(node.childNodes,n=>n.nodeType===3?n.nodeValue:n.localName==='lineBreak'?'\n':n.localName==='tab'?' ':text(n)).join('');
 const names=Object.keys(zip.files).filter(n=>/^Contents\/section\d+\.xml$/.test(n)).sort((a,b)=>+a.match(/\d+/)[0]-+b.match(/\d+/)[0]),pages=[];let page=[],bg=null;
 for(const name of names){const section=parse(await zip.file(name).async('string'));
  if(!bg){
   const ref=all(section,HP,'pageBorderFill')[0]?.getAttribute('borderFillIDRef'),border=all(header,HH,'borderFill').find(e=>e.getAttribute('id')===ref),id=border&&all(border,HC,'img')[0]?.getAttribute('binaryItemIDRef');
   if(id){const content=zip.file('Contents/content.hpf'),doc=content&&parse(await content.async('string')),item=doc&&all(doc,OPF,'item').find(e=>e.getAttribute('id')===id),file=item&&zip.file(item.getAttribute('href'));if(file)bg=URL.createObjectURL(new Blob([await file.async('uint8array')],{type:item.getAttribute('media-type')||'image/jpeg'}));}
  }
  for(const p of section.documentElement.children){
  if(p.localName!=='p')continue;
  if(p.getAttribute('pageBreak')==='1'&&page.length){pages.push(page);page=[];}
  let row=[],dawnStart=!!dawnStyle&&p.getAttribute('styleIDRef')===dawnStyle,paragraphStart=p.getAttribute('styleIDRef')===startStyle||dawnStart;
  const push=()=>{if(dawnStart&&row.length){row[0].dawnStart=true;dawnStart=false;}if(paragraphStart&&row.length){row[0].paragraphStart=true;paragraphStart=false;}page.push(row);row=[];};
  for(const run of p.children){if(run.localName!=='run')continue;const id=run.getAttribute('charPrIDRef'),hex=shapes[id]?.getAttribute('textColor').toUpperCase(),c=kinds[id]||(['#000000','#FFFFFF'].includes(hex)?'k':hex==='#FF0000'?'r':'b');
   for(const t of Array.from(run.children).filter(e=>e.localName==='t'))text(t).split('\n').forEach((part,i)=>{if(i)push();if(part)row.push(c[0]==='#'?{t:part,c:'k',hex:c.toLowerCase()}:{t:part,c});});
  }
  push();
 }}
 if(page.length)pages.push(page);
 // 한글에서 고치다 쪽 나눔이 빠져 count 줄을 넘는 쪽은 줄 수를 늘리지 않고(글자가 작아진다) 문단 경계에서 나눈다. count 줄 이하인 쪽은 그대로 둔다
 const blank=r=>!r.some(x=>x.t.trim()),fit=pg=>{
  if(pg.length<=count)return [pg];
  const groups=[];let g=[];
  let gap=false;      // 글 사이의 빈 줄은 스크롤 보기의 문단 간격이므로 다음 글줄의 paragraphStart 로 남긴다
  for(const row of pg){if(blank(row)){if(g.length){groups.push(g);gap=true}g=[];}else{if(gap&&row[0])row[0].paragraphStart=true;gap=false;g.push(row);}}
  if(g.length)groups.push(g);
  const out=[];let cur=[];
  for(const grp of groups)for(let i=0;i<grp.length;i+=count){
   const part=grp.slice(i,i+count),sep=i===0&&cur.length?1:0;
   if(cur.length&&cur.length+sep+part.length>count){out.push(cur);cur=[];}
   else if(sep)cur.push([]);
   cur.push(...part);
  }
  if(cur.length)out.push(cur);
  return out.length?out:[pg.slice(0,count)];
 };
 let pageSettings=null;const packageFile=zip.file('Contents/content.hpf');if(packageFile){const packageDoc=parse(await packageFile.async('string')),meta=all(packageDoc,OPF,'meta').find(e=>e.getAttribute('name')==='PROMPageSettings');if(meta)try{pageSettings=window.PromPageSettings?.normalize(JSON.parse(meta.textContent))||null}catch(_){}}
 const fitted=pages.flatMap(fit);
 return {pages:fitted,bg,lines:count,dark,pageSettings,template:styles.some(s=>s.getAttribute('name')==='PROM template 0')?0:styles.some(s=>s.getAttribute('name')==='PROM template 3')?3:styles.some(s=>s.getAttribute('name')==='PROM template 2')?2:1};
}
return {create,read};
})();


