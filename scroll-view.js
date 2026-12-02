/* 쪽 사이의 빈 공간 없이 실제 원고 줄을 일정한 간격으로 잇는다. */
window.PromScrollView=class {
  // 지금 화면에 보이는 줄들의 원고 글자 범위 [시작, 끝]. 보이지 않으면 null.
  visibleRange(ranges){
    if(!this.host||this.host.hidden||!this.rows?.length)return null;
    const box=this.host.getBoundingClientRect();if(!box.height)return null;
    let lo=Infinity,hi=-1;
    for(const r of this.rows){const b=r.el.getBoundingClientRect();if(b.bottom<=box.top||b.top>=box.bottom)continue;const g=ranges?.[r.pi]?.[r.li];if(!g||g[1]<=g[0])continue;lo=Math.min(lo,g[0]);hi=Math.max(hi,g[1]);}
    return hi<0?null:[lo,hi];
  }
  static getScale(){try{const n=Number(localStorage.getItem('promScrollTextScale'));if(n>=60&&n<=180)return n;}catch(_){}return this.zoom||100;}
  static setScale(value){const n=Math.max(60,Math.min(180,Math.round(Number(value)/10)*10||100));this.zoom=n;try{localStorage.setItem('promScrollTextScale',String(n));}catch(_){}return n;}
  static getAnchor(){try{const n=localStorage.getItem("promScrollAnchor");if(n!==null&&Number(n)>=.15&&Number(n)<=.5)return Number(n);}catch(_){}return .2;}
  static setAnchor(value){const n=Math.max(.15,Math.min(.5,Number(value)||.2));try{localStorage.setItem("promScrollAnchor",String(n));}catch(_){}return n;}
  static getSpacing(){try{const n=Number(localStorage.getItem("promScrollSpacing"));if(n>=80&&n<=140)return n;}catch(_){}return 80;}
  static setSpacing(value){const n=Math.max(80,Math.min(140,Number(value)||80));try{localStorage.setItem("promScrollSpacing",String(n));}catch(_){}return n;}
  constructor(host){this.host=host;this.key='';this.rows=[];this.gaps=[];this.position='';this.layout='';}
  currentRow(data){
    const spoken=this.rows.filter(r=>{const range=data.ranges?.[r.pi]?.[r.li];return range&&range[1]>range[0];});
    // The page may advance early; only consumed text determines the scroll position.
    return spoken.find(r=>data.cursor<data.ranges[r.pi][r.li][1])||spoken.at(-1)||this.rows.find(r=>r.pi===data.page)||this.rows[0];
  }
  update(data){
    const key=JSON.stringify([data.lines,data.document||[]]);
    if(key!==this.key){
      this.key=key;this.position='';this.layout='';this.host.replaceChildren();this.rows=[];this.gaps=[];
      const content=document.createElement('div');content.className='scroll-content';
      const body=document.createElement('div');body.className='scroll-flow';content.appendChild(body);
      let pendingGap=false;
      (data.document||[]).forEach((pg,pi)=>{
        const nonempty=pg.map((runs,i)=>runs.map(r=>r.t).join('').replace(/\s*>>\s*$/,'').trim()?i:-1).filter(i=>i>=0);
        const first=nonempty[0],last=nonempty.at(-1);
        const count=pg.length;
        for(let li=0;li<count;li++){
          const row=document.createElement('div');row.className='scroll-line';
          const wrap=document.createElement('span');
          const runs=pg[li]||[];
          // 화면에 그릴 때만 쪽 넘김 기호를 제외한다. 원고와 음성 추적 인덱스는 유지한다.
          let remaining=runs.map(r=>r.t).join('').replace(/\s*>>\s*$/,'').length;
          for(const r of runs){const text=r.t.slice(0,remaining);remaining=Math.max(0,remaining-r.t.length);if(!text)continue;const span=document.createElement('span');span.textContent=text;if(/^#[0-9a-f]{6}$/i.test(r.hex||''))span.style.color=r.hex;else if(['b','r','n'].includes(r.c))span.className=r.c;wrap.appendChild(span);}
          const range=data.ranges?.[pi]?.[li];
          if(!wrap.textContent.trim()){
            // Only an interior blank is source spacing; page edge padding is discarded.
            if(li>first&&li<last)pendingGap=true;
            continue;
          }
          if(range&&range[1]===range[0])continue;
          if(this.rows.length&&(pendingGap||runs.some(r=>r.paragraphStart))){
            const gap=document.createElement('div');gap.className='scroll-paragraph-gap';gap.setAttribute('aria-hidden','true');body.appendChild(gap);this.gaps.push(gap);
          }
          pendingGap=false;
          row.appendChild(wrap);body.appendChild(row);this.rows.push({el:row,wrap,pi,li});
          if(this.onSelect){row.title='이 줄부터 따라가기';row.style.cursor='pointer';row.onclick=()=>this.onSelect(pi,li);}
        }
      });
      this.host.appendChild(content);
    }
    const height=this.host.clientHeight||innerHeight;
    const scale=PromScrollView.getScale()/100,anchor=Number.isFinite(data.readingAnchor)?Math.max(0,Math.min(.5,data.readingAnchor)):PromScrollView.getAnchor();
    // 쪽 번호가 보이면 번호가 차지하는 폭만큼 본문 폭을 줄여 글자가 번호와 겹치지 않게 한다(가운데 유지).
    const hostWidth=this.host.clientWidth||innerWidth;
    const naturalWidth=PromSlideLayout.measure(hostWidth,height,Math.max(1,data.lines)).width;
    const columnLeft=this.host.getBoundingClientRect().left+(hostWidth-naturalWidth)/2;
    const numGutter=Math.max(0,Math.ceil((Number(globalThis.PromPageNumberRight)||0)+10-columnLeft));
    const layout=`${this.host.clientWidth}:${height}:${scale}:${anchor}:${PromScrollView.getSpacing()}:${numGutter}`;
    const relayout=layout!==this.layout;
    if(relayout){
      this.layout=layout;this.position='';
      let metrics=PromSlideLayout.measure(this.host.clientWidth||innerWidth,height,Math.max(1,data.lines)),pitch=metrics.height/Math.max(1,data.lines);
      // 세로로 긴 폰 화면: 가로 슬라이드 비율로 재면 글자가 너무 작아진다. 화면 폭에 한 줄 약 18자가 들어가는 크기로 잡는다.
      const w=this.host.clientWidth||innerWidth;
      if(height>w*1.1){const font=w*.94/18;metrics={width:w*.94,height:metrics.height,font};pitch=font*1.6;}
      this.pitch=pitch*scale*PromScrollView.getSpacing()/100;
      this.host.firstElementChild.style.paddingTop=(height*anchor)+'px';
      this.host.firstElementChild.style.paddingBottom=(height*(1-anchor))+'px';
      const flow=this.host.querySelector('.scroll-flow');
      flow.style.width=Math.max(metrics.width*.5,metrics.width-2*numGutter)+'px';flow.style.margin='0 auto';
      flow.style.fontSize=(metrics.font*scale)+'px';
      for(const row of this.rows)row.el.style.height=this.pitch+'px';
      for(const gap of this.gaps)gap.style.height=this.pitch+'px';
      // 세로 폰: 긴 줄만 따로 줄이면 줄마다 글자 크기가 달라 보인다. 줄 95%가 폭에 들어가는 한 가지 크기로 맞춘다.
      if(height>w*1.1&&this.rows.length){
        for(const row of this.rows)row.wrap.style.transform='';
        const ratios=this.rows.map(r=>{const width=r.wrap.scrollWidth,max=r.el.clientWidth;return width>0&&max>0?max/width:1;}).sort((a,b)=>a-b);
        const fit=Math.max(.6,Math.min(1,ratios[Math.floor(ratios.length*.05)]));
        if(fit<1){flow.style.fontSize=(metrics.font*scale*fit)+'px';this.pitch*=fit;for(const row of this.rows)row.el.style.height=this.pitch+'px';for(const gap of this.gaps)gap.style.height=this.pitch+'px';}
      }
      for(const row of this.rows){row.wrap.style.transform='';const width=row.wrap.scrollWidth,max=row.el.clientWidth;if(width>max&&max>0)row.wrap.style.transform=`scale(${max/width})`;}
    }
    this.host.classList.toggle('scroll-dark',data.dark);
    const current=this.currentRow(data);
    for(const r of this.rows){const range=data.ranges?.[r.pi]?.[r.li];r.el.classList.toggle('scroll-current',r===current);r.el.classList.toggle('scroll-read',!!data.dim&&!!range&&range[1]>range[0]&&range[1]<=data.cursor);}
    const position=current?`${current.pi}:${current.li}`:'';
    if(current&&position!==this.position){const far=this.pagePi!=null&&Math.abs(current.pi-this.pagePi)>=3;this.pagePi=current.pi;this.position=position;requestAnimationFrame(()=>{if(!current.el.isConnected||this.position!==position)return;const top=current.el.getBoundingClientRect().top-this.host.getBoundingClientRect().top+this.host.scrollTop,target=Math.max(0,top-height*anchor);if(relayout||far){window.PromSmoothScroll?.cancel(this.host);this.host.scrollTop=target;}else if(window.PromSmoothScroll)window.PromSmoothScroll.to(this.host,target,{maxSpeed:(d=>d>height*2?Infinity:Math.max(this.pitch*2,d*3.5))(Math.abs(target-this.host.scrollTop))});else this.host.scrollTo({top:target,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});}
  }
};
