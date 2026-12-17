(() => {
  'use strict';
  const W=window.Alpine;
  const clamp=(value,min,max)=>Math.max(min,Math.min(value,max));

  function resume(out,{node,button,image,link}){
    const tools=node('div','reader-tools');
    const viewport=node('div','resume-viewport');
    viewport.tabIndex=0;
    viewport.setAttribute('aria-label','简历页面，放大后可拖动或滚动');
    const page=image(W.studioData.asset('resume.jpg'),'公开版个人简历');
    page.draggable=false;
    const sheet=node('div','resume-sheet');
    sheet.append(page);
    viewport.append(sheet);

    const zoomOut=button('−',()=>zoom(level/1.25),'work-button zoom-button');
    const zoomIn=button('+',()=>zoom(level*1.25),'work-button zoom-button');
    const fit=button('适合屏幕',()=>zoom(1));
    const scale=node('output','zoom-level');
    zoomOut.setAttribute('aria-label','缩小简历');
    zoomIn.setAttribute('aria-label','放大简历');
    scale.setAttribute('aria-live','polite');
    tools.append(zoomOut,scale,zoomIn,fit,link('打开 PDF',W.studioData.asset('resume.pdf')));
    out.append(tools,viewport);

    let level=1, fitWidth=0, drag=false, pinch=null, clicked=false, first=null;
    const points=new Map();
    function measure(){
      fitWidth=Math.max(1,Math.min(viewport.clientWidth-24,(viewport.clientHeight-24)*1238/1750,620));
      draw();
    }
    function draw(){
      page.style.width=fitWidth*level+'px';
      scale.value=Math.round(level*100)+'%';
      viewport.dataset.zoomed=String(level>1);
      zoomOut.disabled=level<=1;
      zoomIn.disabled=level>=4;
    }
    function zoom(next, x=viewport.clientWidth/2,y=viewport.clientHeight/2,start){
      const before=page.getBoundingClientRect(), frame=viewport.getBoundingClientRect();
      const anchor=start||{x:(frame.x+x-before.x)/before.width,y:(frame.y+y-before.y)/before.height};
      level=clamp(next,1,4);
      draw();
      const after=page.getBoundingClientRect();
      viewport.scrollLeft+=after.x+after.width*anchor.x-frame.x-x;
      viewport.scrollTop+=after.y+after.height*anchor.y-frame.y-y;
    }
    function pair(){
      const [a,b]=points.values();
      const frame=viewport.getBoundingClientRect();
      return {x:(a.x+b.x)/2-frame.x,y:(a.y+b.y)/2-frame.y,distance:Math.hypot(a.x-b.x,a.y-b.y)};
    }
    viewport.addEventListener('pointerdown',event=>{
      if(event.button!==0||points.size>=2) return;
      const point={x:event.clientX,y:event.clientY};
      points.set(event.pointerId,point);
      if(points.size===1){first=point;drag=false;clicked=event.target===page;}
      viewport.setPointerCapture(event.pointerId);
      if(points.size===2){
        const center=pair(), target=page.getBoundingClientRect(), frame=viewport.getBoundingClientRect();
        pinch={distance:Math.max(10,center.distance),level,x:(frame.x+center.x-target.x)/target.width,y:(frame.y+center.y-target.y)/target.height};
        drag=true;
      }
    });
    viewport.addEventListener('pointermove',event=>{
      const before=points.get(event.pointerId);
      if(!before)return;
      const point={x:event.clientX,y:event.clientY};
      points.set(event.pointerId,point);
      if(points.size===2&&pinch){
        const center=pair();
        zoom(pinch.level*center.distance/pinch.distance,center.x,center.y,pinch);
      }else if(level>1&&(drag||Math.hypot(point.x-first.x,point.y-first.y)>5)){
        drag=true;
        viewport.scrollBy(before.x-point.x,before.y-point.y);
      }
    });
    function release(event){
      if(!points.delete(event.pointerId))return;
      pinch=null;
      if(!points.size&&clicked&&!drag&&event.type==='pointerup'){
        const bounds=viewport.getBoundingClientRect();
        zoom(level===1?1.75:1,event.clientX-bounds.x,event.clientY-bounds.y);
      }
    }
    for(const event of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(event,release);
    const observer=new ResizeObserver(measure);
    observer.observe(viewport);
    measure();
    return {dispose:()=>observer.disconnect(),keys(event){
      if(event.key==='+'||event.key==='=')zoom(level*1.25);
      else if(event.key==='-')zoom(level/1.25);
      else if(event.key==='0')zoom(1);
      else if(event.key==='Enter'&&event.target===viewport)zoom(level===1?1.75:1);
      else return false;
      return true;
    }};
  }

  function winter(out,{node,button,image,link}){
    const data=W.studioData.winter;
    const narrow=matchMedia('(max-width: 650px)');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const canvas=node('div','winter-stage');
    const book=node('div','winter-book');
    const sheet=node('div','winter-spread');
    const bar=node('div','winter-tools');
    const count=node('output','winter-count');
    count.setAttribute('aria-live','polite');
    const previous=button('‹',()=>turn(-1),'work-button winter-prev');
    const next=button('›',()=>turn(1),'work-button winter-next');
    previous.setAttribute('aria-label','上一页');
    next.setAttribute('aria-label','下一页');
    bar.append(previous,count,next,link('打开全本 PDF',data.pdf));
    book.append(sheet);canvas.append(book);out.append(canvas,bar);

    let page=0,leaf=null,animation=null,swipe=null,lastSwipe=-Infinity;
    const first=(number)=>narrow.matches||number===0?number:number-(number+1)%2;
    const visible=(number)=>!number?[]:narrow.matches||number===data.count?[number]:[number,number+1];
    function pageImage(number){
      const photo=image(data.page(number),'《冬之旅》第 '+number+' 页');
      photo.draggable=false;
      photo.addEventListener('error',()=>photo.replaceWith(node('span','work-empty','本页暂时无法打开')));
      return photo;
    }
    function jacket(){
      const cover=node('div','winter-jacket');
      const picture=image(data.cover,'');
      picture.draggable=false;
      cover.append(picture,node('span','winter-subtitle','WINTERREISE'),node('strong','','冬之旅'),
        node('span','winter-tag','数智插画集'),node('span','winter-open','点击翻开 →'));
      return cover;
    }
    function face(number){
      return number===0?jacket():number>data.count?node('div','winter-paper'):pageImage(number);
    }
    const neighbors=new Map();
    function prefetch(numbers){
      const keep=numbers.filter(n=>n>=1&&n<=data.count);
      for(const key of neighbors.keys())if(!keep.includes(key))neighbors.delete(key);
      for(const number of keep)if(!neighbors.has(number)){
        const preload=new Image();
        preload.decoding='async';
        preload.src=data.page(number);
        neighbors.set(number,preload);
      }
    }
    function draw(){
      const start=first(page);
      const pages=visible(start);
      const hadPageFocus=sheet.contains(document.activeElement);
      book.dataset.mode=!page?'cover':narrow.matches?'single':'spread';
      sheet.replaceChildren();
      if(!page){
        const open=button('',()=>turn(1),'winter-page winter-cover');
        open.setAttribute('aria-label','翻开《冬之旅》');
        open.append(jacket());
        sheet.append(open);
      }else{
        for(const [index,number] of pages.entries()){
          const direction=narrow.matches||index===1?1:-1;
          const key=button('',()=>turn(direction),'winter-page');
          key.setAttribute('aria-label','第 '+number+' 页 · '+(direction===1?'下一页':'上一页'));
          key.append(pageImage(number));
          if(pages.length===1&&direction===1)key.dataset.single='';
          sheet.append(key);
        }
        if(!narrow.matches&&pages.length===1)sheet.append(node('div','winter-page winter-paper'));
      }
      count.value=page?(pages.join('–')+' / '+data.count):'封面';
      previous.disabled=!page;
      next.disabled=start===data.count;
      if(hadPageFocus)(next.disabled?previous:next).focus({preventScroll:true});
      prefetch(page?narrow.matches?[start-1,start+1]:[start-2,start-1,start+2,start+3]:[1,2]);
    }
    function clearTurn(){
      animation?.cancel();
      animation=null;
      leaf?.remove();
      leaf=null;
    }
    function turn(direction){
      const start=first(page);
      const step=narrow.matches?1:2;
      const to=!page?direction>0?1:0:clamp(start+direction*step,0,data.count);
      if(to===start)return;
      const fromCover=page===0;
      clearTurn();
      page=to;
      draw();
      if(reduced.matches)return;
      leaf=node('div','winter-leaf');
      const front=node('div','winter-leaf-front'), rear=node('div','winter-leaf-rear');
      leaf.setAttribute('aria-hidden','true');
      leaf.dataset.direction=direction>0?'next':'previous';
      if(fromCover||narrow.matches||!to)leaf.dataset.single='';
      front.append(face(direction>0&&!fromCover&&!narrow.matches?start+1:start));
      rear.append(face(direction>0?to:!narrow.matches&&to?to+1:to));
      leaf.append(front,rear);book.append(leaf);
      const angle=direction>0?-180:180;
      const currentLeaf=leaf;
      const frames=leaf.hasAttribute('data-single')?
        [{transform:'rotateY(0deg)',opacity:1},{transform:'rotateY('+angle*.55+'deg)',opacity:0,offset:.67},{transform:'rotateY('+angle+'deg)',opacity:0}]:
        [{transform:'rotateY(0deg)'},{transform:'rotateY('+angle+'deg)'}];
      animation=leaf.animate(frames,{duration:460,easing:'cubic-bezier(.37,.06,.30,1)'});
      animation.addEventListener('finish',()=>{
        currentLeaf.remove();
        if(leaf===currentLeaf){leaf=null;animation=null;}
      });
    }
    function resize(){clearTurn();draw();}
    book.addEventListener('touchstart',event=>{
      swipe=event.touches.length===1?{x:event.touches[0].clientX,y:event.touches[0].clientY}:null;
    },{passive:true});
    book.addEventListener('touchend',event=>{
      if(!swipe)return;
      const touch=event.changedTouches[0],dx=touch.clientX-swipe.x,dy=touch.clientY-swipe.y;
      swipe=null;
      if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.4){
        turn(dx<0?1:-1);
        lastSwipe=performance.now();
      }
    },{passive:true});
    book.addEventListener('touchcancel',()=>{swipe=null;},{passive:true});
    book.addEventListener('click',event=>{
      if(event.detail&&performance.now()-lastSwipe<320){event.stopPropagation();return;}
      if(!page||!narrow.matches||!event.target.closest('[data-single]'))return;
      const box=book.getBoundingClientRect();
      if(event.clientX && event.clientX<box.x+box.width*.34){event.stopPropagation();turn(-1);}
    },true);
    narrow.addEventListener('change',resize);
    reduced.addEventListener('change',clearTurn);
    draw();
    return {dispose(){
      clearTurn();
      narrow.removeEventListener('change',resize);
      reduced.removeEventListener('change',clearTurn);
      neighbors.clear();
    },keys(event){
      if(event.key==='ArrowLeft')turn(-1);
      else if(event.key==='ArrowRight')turn(1);
      else return false;
      return true;
    }};
  }
  W.studioReaders={resume,winter};
})();
