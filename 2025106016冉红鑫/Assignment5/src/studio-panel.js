(() => {
  'use strict';
  const W=window.Alpine;
  const node=(tag,classes,text)=>{
    const element=document.createElement(tag);
    if(classes)element.className=classes;
    if(text)element.textContent=text;
    return element;
  };

  W.studioPanels=function studioPanels(root,{screenChanged,albumTurned,closed}={}) {
    const {asset,books,projects,story,posts,albums}=W.studioData;
    const title=root.querySelector('#work-title'), body=root.querySelector('#work-body');
    const back=root.querySelector('#work-back'), closeButton=root.querySelector('#work-close');
    const stack=[];
    let previousFocus,lastCleanup,keys=null;
    const renderButton=(label,action,classes='work-button')=>{
      const button=node('button',classes,label);
      button.type='button';
      button.addEventListener('click',action);
      return button;
    };
    function link(label,url){
      const link=node('a','work-button',label);
      link.href=url;
      link.target='_blank';
      link.rel='noopener noreferrer';
      return link;
    }
    function image(src,alt){
      const picture=node('img','');
      picture.src=src;
      picture.alt=alt;
      picture.decoding='async';
      return picture;
    }
    function mediaWarning(label){return node('p','work-empty',label);}
    function render(screen,focus=true){
      if(lastCleanup)lastCleanup();
      lastCleanup=null;keys=null;
      title.textContent=screen.title;
      body.replaceChildren();
      body.dataset.layout=screen.layout||'';
      root.dataset.kind=screen.kind||'paper';
      back.hidden=stack.length<2;
      screen.draw(body);
      body.scrollTop=0;
      screenChanged?.(screen.key,screen.count);
      if(focus)closeButton.focus({preventScroll:true});
    }
    function push(screen){stack.push(screen);render(screen);}
    function goBack(){
      if(stack.length<2){close();return;}
      stack.pop();render(stack.at(-1));
    }
    back.addEventListener('click',goBack);
    function close(){
      if(!root.open)return;
      closeLightbox();
      if(lastCleanup)lastCleanup();
      lastCleanup=null;keys=null;stack.length=0;
      root.close();
      body.replaceChildren();
      previousFocus?.focus({preventScroll:true});
      closed?.();
    }
    closeButton.addEventListener('click',close);
    root.addEventListener('cancel',(e)=>{e.preventDefault();close();});
    root.addEventListener('keydown',(e)=>{if(e.target.tagName!=='SELECT'&&keys?.(e)){e.preventDefault();e.stopPropagation();}});

    function albumGrid(name,items,kind){
      return {title:name,kind,draw(out){
        if(!items.length){out.append(mediaWarning('还没有照片'));return;}
        const grid=node('div','photo-grid');
        items.forEach((entry,index)=>{
          const item=renderButton('',()=>openLightbox(name,items,index),'photo-tile');
          const thumb=image(entry.thumb||entry.src,entry.title);
          thumb.loading='lazy';
          thumb.addEventListener('error',()=>{thumb.hidden=true;item.prepend(node('span','unavailable','图片暂不可用'));});
          item.append(thumb,node('span','photo-caption',entry.title));
          grid.append(item);
        });
        out.append(grid);
      }};
    }

    function viewer(name,items,index,kind){
      return {title:name,kind,layout:'viewer',draw(out){
        const stage=node('div','photo-stage'), caption=node('div','photo-info');
        const prev=renderButton('←',()=>change(-1));prev.setAttribute('aria-label','上一张');
        const next=renderButton('→',()=>change(1));next.setAttribute('aria-label','下一张');
        function change(step){index=(index+step+items.length)%items.length;draw();}
        function draw(){
          const entry=items[index], photo=image(entry.src,entry.title);
          photo.addEventListener('error',()=>{if(photo.isConnected)photo.replaceWith(mediaWarning('这张图片无法打开，可以继续翻页。'));});
          stage.replaceChildren(photo);
          caption.replaceChildren(node('strong','',entry.title),node('span','',[entry.date,entry.source].filter(Boolean).join(' · ')),
            node('span','photo-count',(index+1)+' / '+items.length));
        }
        let x,y;
        stage.addEventListener('touchstart',(e)=>{x=e.touches[0].clientX;y=e.touches[0].clientY;},{passive:true});
        stage.addEventListener('touchend',(e)=>{
          const t=e.changedTouches[0],dx=t.clientX-x,dy=t.clientY-y;
          if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.4)change(dx<0?1:-1);
        },{passive:true});
        keys=(e)=>{
          if(e.key==='ArrowLeft'){change(-1);return true;}
          if(e.key==='ArrowRight'){change(1);return true;}
          return false;
        };
        out.append(stage,caption);
        const controls=node('div','photo-arrows');
        controls.append(prev,next);
        if(items.length>1)out.append(controls);
        draw();
      }};
    }

    let lightbox=null;
    function openLightbox(name,items,index){
      closeLightbox();
      const box=node('div','lightbox');
      box.setAttribute('role','dialog');
      box.setAttribute('aria-modal','true');
      box.setAttribute('aria-label',name+' 画册翻页');
      const backdrop=node('div','lightbox-backdrop');
      const book=node('div','book');
      const spine=node('div','book-spine');
      const leftPage=node('div','book-page');
      const rightPage=node('div','book-page');
      const caption=node('div','book-caption');
      const prev=renderButton('←',()=>change(-1),'book-arrow');prev.setAttribute('aria-label','上一页');
      const next=renderButton('→',()=>change(1),'book-arrow');next.setAttribute('aria-label','下一页');
      const closeBtn=renderButton('×',closeLightbox,'book-close');closeBtn.setAttribute('aria-label','关闭画册');
      const counter=node('span','book-count');
      const total=items.length;
      let spread=Math.floor(index/2);
      let animating=false;

      function pageContent(entry,side){
        const wrap=node('figure','book-figure');
        if(!entry){wrap.append(node('span','book-empty',''));return wrap;}
        const photo=image(entry.src,entry.title);
        photo.addEventListener('error',()=>{photo.replaceWith(node('span','work-empty','这张图片无法打开。'));});
        const fig=node('figcaption','book-figcaption',entry.title);
        wrap.append(photo,fig);
        return wrap;
      }
      function renderSpread(dir){
        const li=items[spread*2], ri=items[spread*2+1];
        leftPage.replaceChildren(pageContent(li,'left'));
        rightPage.replaceChildren(pageContent(ri,'right'));
        caption.replaceChildren(node('strong','',name),node('span','',[li?.title,ri?.title].filter(Boolean).join(' · ')));
        counter.textContent=(spread*2+1)+(ri?'–'+(spread*2+2):'')+' / '+total;
        book.classList.toggle('at-start',spread===0);
        book.classList.toggle('at-end',spread===Math.floor((total-1)/2));
        if(dir>0){book.classList.remove('flip-left');void book.offsetWidth;book.classList.add('flip-left');}
        else if(dir<0){book.classList.remove('flip-right');void book.offsetWidth;book.classList.add('flip-right');}
      }
      function change(step){
        if(animating)return;
        const nextSpread=spread+step;
        if(nextSpread<0||nextSpread>Math.floor((total-1)/2))return;
        animating=true;
        spread=nextSpread;
        renderSpread(step);
        setTimeout(()=>{animating=false;book.classList.remove('flip-left','flip-right');},520);
      }
      backdrop.addEventListener('click',closeLightbox);
      box.addEventListener('click',(e)=>{if(e.target===box)closeLightbox();});
      document.addEventListener('keydown',onKey,true);
      function onKey(e){
        if(e.key==='Escape'){e.preventDefault();closeLightbox();}
        else if(e.key==='ArrowLeft'){e.preventDefault();change(-1);}
        else if(e.key==='ArrowRight'){e.preventDefault();change(1);}
      }
      let x,y;
      book.addEventListener('touchstart',(e)=>{x=e.touches[0].clientX;y=e.touches[0].clientY;},{passive:true});
      book.addEventListener('touchend',(e)=>{
        const t=e.changedTouches[0],dx=t.clientX-x,dy=t.clientY-y;
        if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.4)change(dx<0?1:-1);
      },{passive:true});
      book.append(spine,leftPage,rightPage);
      book.append(prev,next);
      box.append(backdrop,book,caption,counter,closeBtn);
      document.body.append(box);
      lightbox={box,cleanup(){document.removeEventListener('keydown',onKey,true);box.remove();}};
      renderSpread(0);
      requestAnimationFrame(()=>box.classList.add('is-open'));
    }
    function closeLightbox(){
      if(lightbox){lightbox.cleanup();lightbox=null;}
    }
    function cameraAlbum(name,items){
      return {title:name,kind:'camera',key:'album',count:items.length,layout:'carousel',draw(out){
        const row=node('div','carousel-row');
        const photoArea=node('div','carousel-photo');
        const caption=node('div','carousel-caption');
        caption.setAttribute('aria-live','polite');
        caption.setAttribute('aria-atomic','true');
        let index=0;

        function drawPhoto(){
          const entry=items[index];
          const picture=image(entry.src,entry.title);
          picture.draggable=false;
          picture.addEventListener('error',()=>{
            picture.replaceWith(mediaWarning('这张照片暂时无法打开'));
          });
          photoArea.replaceChildren(picture);
          const count=node('span','photo-count',(index+1)+' / '+items.length);
          const details=node('div','carousel-details');
          details.append(node('strong','',entry.title));
          const credit=[entry.date,entry.source].filter(Boolean).join(' · ');
          if(credit)details.append(node('span','',credit));
          caption.replaceChildren(details,count);
        }
        function change(step){
          index=(index+step+items.length)%items.length;
          drawPhoto();
          albumTurned?.(step);
        }
        row.append(photoArea);
        out.append(row,caption);
        if(!items.length){
          photoArea.append(mediaWarning('还没有照片'));
          return;
        }
        drawPhoto();
        if(items.length===1)return;

        const previous=renderButton('‹',()=>change(-1),'carousel-arrow carousel-previous');
        const next=renderButton('›',()=>change(1),'carousel-arrow carousel-next');
        previous.setAttribute('aria-label','上一张');
        next.setAttribute('aria-label','下一张');
        row.append(previous,next);
        keys=(e)=>{
          if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return false;
          change(e.key==='ArrowLeft'?-1:1);
          return true;
        };
        let swipe=null;
        photoArea.addEventListener('pointerdown',(e)=>{
          if(e.pointerType!=='touch'||!e.isPrimary)return;
          swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
          photoArea.setPointerCapture(e.pointerId);
        });
        photoArea.addEventListener('pointerup',(e)=>{
          if(swipe?.id!==e.pointerId)return;
          const dx=e.clientX-swipe.x, dy=e.clientY-swipe.y;
          swipe=null;
          if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.4)change(dx<0?1:-1);
        });
        photoArea.addEventListener('lostpointercapture',()=>{swipe=null;});
      }};
    }

    const albumSelector=()=>({title:'摄像机',kind:'camera',key:'album-choice',draw(out){
      const row=node('div','album-choices');
      for(const [key,name] of [['inspiration','灵感相册'],['personal','个人相册']]){
        const entry=renderButton('',()=>push(cameraAlbum(name,albums[key])),'album-choice');
        entry.append(node('i','album-icon','▧'),node('strong','',name),node('small','',albums[key].length+' 张'));
        row.append(entry);
      }
      out.append(row);
    }});

    function videoScreen(name,url){
      return {title:name,layout:'video',draw(out){
        const video=node('video','work-video');
        video.controls=true;video.playsInline=true;video.preload='metadata';
        video.src=url;
        video.addEventListener('error',()=>video.replaceWith(mediaWarning('视频暂时无法播放。')));
        out.append(video);
        lastCleanup=()=>{video.pause();video.removeAttribute('src');video.load();};
      }};
    }
    function projectScreen(p){
      return {title:p.title,draw(out){
        const header=node('div','project-intro');
        const words=node('div','project-copy');
        words.append(node('p','work-kicker',p.kind),node('p','',p.summary));
        if(p.award)words.append(node('strong','project-award',p.award));
        if(p.role)words.append(node('p','muted',p.role));
        if(p.cover){
          const cover=image(p.cover,p.title);cover.className='project-cover';
          header.append(cover);
        }
        header.append(words);out.append(header);
        const actions=node('div','work-actions');
        for(const [caption,url] of p.videos||[])actions.append(renderButton(caption,()=>push(videoScreen(caption,url))));
        for(const entry of p.links||[])actions.append(link(entry.title,entry.url));
        if(p.photos)actions.append(renderButton(p.id==='06'?'翻看精选内页':'查看作品图',()=>push(albumGrid(p.title,p.photos,'paper'))));
        if(p.pdf)actions.append(link('打开全本 PDF',p.pdf));
        if(p.story)actions.append(renderButton('打开分镜本',()=>push(viewer('阿影 · 分镜本',story,0,'paper'))));
        out.append(actions);
      }};
    }
    function projectPicker(){
      return {title:'项目预览',kind:'desktop',key:'projects',draw(out){
        for(const category of ['影视与影像','数据与交互','文化与设计','传播与运营']){
          const section=node('section','project-section');
          section.append(node('h3','',category));
          const grid=node('div','project-grid');
          for(const project of projects.filter(p=>p.category===category)){
            const card=renderButton('',()=>push(projectScreen(project)),'project-tile');
            if(project.cover)card.append(image(project.cover,''));
            card.append(node('span','',project.title));grid.append(card);
          }
          section.append(grid);out.append(section);
        }
        const experiments=node('section','project-section');
        experiments.append(node('h3','','网页实验'));
        const links=node('div','work-actions');
        for(const [name,file] of [['雨夜便利店','rain'],['Insta360 Ace Pro 2 结构拆解','insta'],['沉默的螺旋','spiral']])links.append(link(name,asset('experiments/'+file+'.html')));
        experiments.append(links);out.append(experiments);
      }};
    }
    function resume(){
      return {title:'个人简历',draw(out){
        const open=link('打开公开版 PDF',asset('resume.pdf'));
        const preview=image(asset('resume.jpg'),'公开版简历预览');
        preview.className='resume-preview';
        out.append(open,preview);
      }};
    }
    function snake(){
      return {title:'贪吃蛇',kind:'desktop',layout:'snake',draw(out){
        const canvas=node('canvas','snake-board');canvas.width=400;canvas.height=400;
        canvas.setAttribute('aria-label','贪吃蛇棋盘');
        const status=node('p','snake-status','按方向键开始');
        const start=renderButton('开始 / 重来',()=>game.reset());
        const pad=node('div','snake-pad');
        const game=W.snake(canvas,(running,score)=>{
          status.textContent=running==='end'?'游戏结束 · '+score+' 分':running?'已得 '+score+' 分':'按方向键开始';
        });
        const directions=[['↑','ArrowUp','向上'],['←','ArrowLeft','向左'],['↓','ArrowDown','向下'],['→','ArrowRight','向右']];
        for(const [symbol,key,label] of directions){
          const button=renderButton(symbol,()=>game.turn(key));
          button.setAttribute('aria-label',label);
          pad.append(button);
        }
        keys=e=>game.turn(e.key);
        lastCleanup=game.dispose;
        out.append(canvas,status,pad,start);
      }};
    }
    const desktop=()=>({title:'老式电脑',kind:'desktop',key:'desktop',draw(out){
      const icons=node('div','desktop-icons');
      for(const [mark,label,screen] of [['▤','个人简历',resume],['⌁','贪吃蛇',snake],['▦','项目预览',projectPicker]]){
        const icon=renderButton('',()=>push(screen()),'desktop-icon');
        if(screen===projectPicker)icon.classList.add('projects-icon');
        icon.append(node('i','',mark),node('strong','',label));icons.append(icon);
      }
      out.append(icons);
    }});
    function phone(){
      return {title:'发布记录',kind:'phone',draw(out){
        const feed=node('div','phone-feed');
        for(const [i,entry] of posts.entries()){
          const card=node('article','post-card');
          card.append(node('small','',i===3?'小红书':i===2?'微信视频号':'抖音 · 遇虹桥'),node('strong','',entry.title));
          if(i===3)card.append(node('p','','从脚本改稿到角色一致性，回顾短片从实拍方案转为 AI 制作的过程。'));
          card.append(link(i===3?'打开复盘':'观看发布内容',entry.url));
          feed.append(card);
        }
        out.append(feed);
      }};
    }
    function bookScreen(book){
      return {title:book.title,draw(out){
        const layout=node('div','reading-layout');
        layout.append(image(book.cover,book.title));
        const entry=node('section','reading-note');
        const notes=albums.notes?.[book.id];
        entry.append(node('h3','','读书笔记'));
        if(notes){
          for(const line of notes.split(/\r?\n/).filter(Boolean)){
            const heading=/^#{1,6}\s+/.test(line);
            entry.append(node(heading?'h4':'p','',line.replace(/^#{1,6}\s+/,'').replace(/\*\*([^*]+)\*\*/g,'$1')));
          }
        }else entry.append(mediaWarning('读书笔记待补充'));
        layout.append(entry);out.append(layout);
      }};
    }

    function open(id) {
      let screen;
      if(id==='computer')screen=desktop();
      if(id==='camera')screen=albumSelector();
      if(id==='phone')screen=phone();
      if(id==='story')screen=story.length?viewer('阿影 · 分镜本',story,0,'paper'):albumGrid('阿影 · 分镜本',[],'paper');
      if(id.startsWith('project-'))screen=projectScreen(projects.find(p=>p.id===id.slice(8)));
      if(id.startsWith('book-'))screen=bookScreen(books.find(b=>b.id===Number(id.slice(5))));
      if(!screen)return false;
      previousFocus=document.activeElement;
      stack.length=0;
      root.showModal();
      push(screen);
      return true;
    }
    return {open,close,get opened(){return root.open;}};
  };
})();
