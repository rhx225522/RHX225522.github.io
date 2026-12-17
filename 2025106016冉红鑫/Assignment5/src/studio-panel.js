(() => {
  'use strict';
  const W=window.Alpine;
  const node=(tag,classes,text)=>{
    const element=document.createElement(tag);
    if(classes)element.className=classes;
    if(text)element.textContent=text;
    return element;
  };
  const icons={
    document:'M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6m-6 4h6',
    game:'M5 7h14l2 10-2 1.5-4-3.5H9l-4 3.5L3 17z M7 11h4m-2-2v4m6-1h1m1-2h1',
    grid:'M3 3h7v7H3z m11 0h7v7h-7z M3 14h7v7H3z m11 0h7v7h-7z'
  };
  function icon(name){
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');
    const path=document.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    path.setAttribute('d',icons[name]);
    svg.append(path);
    return svg;
  }
  function button(label,action,classes='work-button'){
    const element=node('button',classes,label);
    element.type='button';
    element.addEventListener('click',action);
    return element;
  }
  function link(label,url,classes='work-button'){
    const element=node('a',classes,label);
    element.href=url;
    element.target='_blank';
    element.rel='noopener noreferrer';
    return element;
  }
  function image(src,alt='',lazy=false){
    const picture=node('img');
    picture.src=src;
    picture.alt=alt;
    picture.decoding='async';
    if(lazy)picture.loading='lazy';
    return picture;
  }
  function warning(text){return node('p','work-empty',text);}
  function glyph(text,classes){
    const mark=node('span',classes,text);
    mark.setAttribute('aria-hidden','true');
    return mark;
  }

  W.studioPanels=function studioPanels(root,{screenChanged,albumTurned,closed}={}) {
    const {asset,books,projects,story,posts,albums,experiments}=W.studioData;
    const title=root.querySelector('#work-title'), body=root.querySelector('#work-body');
    const back=root.querySelector('#work-back'), closeButton=root.querySelector('#work-close');
    const stylePicker=root.querySelector('#work-style');
    const stack=[];
    let previousFocus,cleanup,keys;
    const readerTools={node,button,image,link};

    function release(){
      cleanup?.();
      cleanup=null;
      keys=null;
    }
    function render(frame){
      release();
      const {screen}=frame;
      body.dataset.layout=screen.layout||'standard';
      root.dataset.layout=body.dataset.layout;
      root.removeAttribute('data-orientation');
      title.textContent=screen.title;
      back.hidden=stack.length<2&&screen.layout!=='read-winter';
      back.setAttribute('aria-label',stack.length<2?'返回书架':'返回上一层');
      stylePicker.hidden=!['desktop','albums'].includes(body.dataset.layout);
      const fragment=document.createDocumentFragment();
      screen.draw(fragment);
      body.replaceChildren(fragment);
      screen.mount?.(body);
      body.scrollTop=frame.scrollTop;
      if(frame.focus)body.querySelector('[data-focus="'+frame.focus+'"]')?.focus({preventScroll:true});
      if(!body.contains(document.activeElement))closeButton.focus({preventScroll:true});
      screenChanged?.(screen.key,screen.count);
    }
    function push(screen){
      const frame=stack.at(-1);
      if(frame){
        frame.scrollTop=body.scrollTop;
        frame.focus=document.activeElement?.dataset.focus;
      }
      const next={screen,scrollTop:0};
      stack.push(next);
      render(next);
    }
    function goBack(){
      if(stack.length<2){close();return;}
      stack.pop();
      render(stack.at(-1));
    }
    function close(){
      if(!root.open)return;
      release();
      stack.length=0;
      root.close();
    }
    back.addEventListener('click',goBack);
    closeButton.addEventListener('click',close);
    root.addEventListener('cancel',event=>{event.preventDefault();close();});
    root.addEventListener('close',()=>{
      if(root.open)return;
      release();
      stack.length=0;
      body.replaceChildren();
      previousFocus?.focus({preventScroll:true});
      closed?.();
    });
    root.addEventListener('keydown',event=>{
      if(!event.target.closest('select,input,video')&&keys?.(event)){
        event.preventDefault();
        event.stopPropagation();
      }
    });

    function artCard(label,subtitle,art,action,{mark,extra='',focus}={}){
      const card=button('',action,'work-entry '+extra);
      const picture=node('div','entry-media');
      picture.append(art);
      const row=node('div','entry-label');
      if(mark){
        const tile=node('span','entry-icon');
        tile.append(icon(mark));row.append(tile);
      }
      const copy=node('div','entry-copy');
      copy.append(node('strong','',label),node('small','',subtitle));
      row.append(copy,glyph('→','entry-arrow'));
      card.append(picture,row);
      if(focus)card.dataset.focus=focus;
      return card;
    }
    function resume(){
      return {title:'个人简历',layout:'read-resume',draw(){},mount(out){
        const reader=W.studioReaders.resume(out,readerTools);
        cleanup=reader.dispose;
        keys=reader.keys;
      }};
    }
    function winter(){
      return {title:'冬之旅',layout:'read-winter',draw(){},mount(out){
        const reader=W.studioReaders.winter(out,readerTools);
        cleanup=reader.dispose;
        keys=reader.keys;
      }};
    }
    function snakeArt(){
      const canvas=node('canvas','snake-cover');
      canvas.width=250;canvas.height=190;
      const ctx=canvas.getContext('2d');
      const wash=ctx.createLinearGradient(0,0,250,190);
      wash.addColorStop(0,'#233833');wash.addColorStop(1,'#142622');
      ctx.fillStyle=wash;
      ctx.fillRect(0,0,250,190);
      ctx.fillStyle='#3a5348';
      for(let y=21;y<179;y+=15)for(let x=20;x<240;x+=15)ctx.fillRect(x,y,1,1);
      const snake=[[3,9],[3,8],[3,7],[4,7],[5,7],[6,7],[6,6],[6,5],[7,5],[8,5],[9,5],[9,4],[9,3],[10,3],[11,3]];
      snake.forEach(([x,y],i)=>{
        ctx.fillStyle=i<4?'#6f9e71':i<10?'#94be89':'#bade9d';
        ctx.fillRect(13+x*15,14+y*15,14,14);
      });
      ctx.fillStyle='#263f35';
      ctx.fillRect(188,62,2,2);ctx.fillRect(188,68,2,2);
      ctx.fillStyle='#e6a26d';
      ctx.fillRect(207,60,12,11);ctx.fillRect(209,58,8,15);
      ctx.fillStyle='#bce396';ctx.fillRect(214,55,4,2);
      return canvas;
    }
    function snake(){
      return {title:'贪吃蛇',layout:'snake',draw(out){
        const canvas=node('canvas','snake-board');
        canvas.width=400;canvas.height=400;
        canvas.setAttribute('aria-label','贪吃蛇棋盘');
        const status=node('p','snake-status','按方向键开始');
        const start=button('开始 / 重来',()=>game.reset());
        const pad=node('div','snake-pad');
        const game=W.snake(canvas,(running,score)=>{
          status.textContent=running==='end'?'游戏结束 · '+score+' 分':running?'已得 '+score+' 分':'按方向键开始';
        });
        for(const [symbol,key,label] of [['↑','ArrowUp','向上'],['←','ArrowLeft','向左'],['↓','ArrowDown','向下'],['→','ArrowRight','向右']]){
          const control=button(symbol,()=>game.turn(key));
          control.setAttribute('aria-label',label);
          pad.append(control);
        }
        keys=event=>game.turn(event.key);
        cleanup=game.dispose;
        out.append(canvas,status,pad,start);
      }};
    }
    const desktop=()=>({title:'老式电脑',layout:'desktop',key:'desktop',draw(out){
      const entries=node('div','desktop-icons');
      const collage=node('div','entry-collage');
      for(const id of ['04','02','06'])collage.append(image(projects.find(p=>p.id===id).cover));
      entries.append(
        artCard('个人简历','公开版 PDF',image(asset('resume.jpg')),()=>push(resume()),{mark:'document',extra:'resume-entry',focus:'resume'}),
        artCard('贪吃蛇','小游戏',snakeArt(),()=>push(snake()),{mark:'game',focus:'snake'}),
        artCard('项目预览',projects.length+' 件作品 · 网页实验',collage,()=>push(projectPicker()),{mark:'grid',extra:'projects-icon',focus:'projects'})
      );
      out.append(entries);
    }});

    const orientation=new Map();
    function album(name,items,start=0,key='album'){
      let index=start;
      return {title:name,key,count:items.length,layout:'carousel',draw(out){
        if(!items.length){out.append(warning('这本相册还没有照片'));return;}
        const stage=node('div','carousel-photo');
        const footer=node('div','carousel-footer');
        const caption=node('div','carousel-details');
        const count=node('output','photo-count');
        count.setAttribute('aria-live','polite');
        const prev=button('‹',()=>change(-1),'work-button carousel-previous');
        const next=button('›',()=>change(1),'work-button carousel-next');
        prev.setAttribute('aria-label','上一张');
        next.setAttribute('aria-label','下一张');
        const controls=node('div','carousel-arrows');
        if(items.length>1)controls.append(prev,count,next);
        else controls.append(count);
        footer.append(caption,controls);
        out.append(stage,footer);
        let swipe=null,pending=0;
        function draw(){
          const token=++pending;
          const entry=items[index], photo=image(entry.src,entry.title);
          photo.draggable=false;
          function display(){
            if(token!==pending||!root.open)return;
            const mode=photo.naturalWidth>=photo.naturalHeight?'landscape':'portrait';
            orientation.set(entry.src,mode);
            root.dataset.orientation=mode;
            stage.replaceChildren(photo);
            photo.animate?.([{opacity:.68},{opacity:1}],{duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:180});
          }
          if(orientation.has(entry.src))root.dataset.orientation=orientation.get(entry.src);
          if(photo.complete&&photo.naturalWidth)display();
          else photo.addEventListener('load',display,{once:true});
          photo.addEventListener('error',()=>{
            if(token===pending)stage.replaceChildren(warning('这张照片暂时无法打开'));
          },{once:true});
          caption.replaceChildren(node('strong','',entry.title));
          const credit=[entry.date,entry.source].filter(Boolean).join(' · ');
          if(credit)caption.append(node('small','',credit));
          count.value=(index+1)+' / '+items.length;
          if(items.length>1){
            const neighbor=new Image();
            neighbor.src=items[(index+1)%items.length].src;
          }
        }
        function change(step){
          index=(index+step+items.length)%items.length;
          draw();
          if(key==='album')albumTurned?.(step);
        }
        draw();
        cleanup=()=>{pending++;};
        if(items.length<2)return;
        keys=event=>{
          if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return false;
          change(event.key==='ArrowLeft'?-1:1);
          return true;
        };
        stage.addEventListener('pointerdown',event=>{
          if(event.pointerType!=='touch'||!event.isPrimary)return;
          swipe={id:event.pointerId,x:event.clientX,y:event.clientY};
          stage.setPointerCapture(event.pointerId);
        });
        stage.addEventListener('pointerup',event=>{
          if(swipe?.id!==event.pointerId)return;
          const dx=event.clientX-swipe.x,dy=event.clientY-swipe.y;
          swipe=null;
          if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.4)change(dx<0?1:-1);
        });
        stage.addEventListener('lostpointercapture',()=>{swipe=null;});
      }};
    }
    function emptyAlbum(){
      const art=node('div','empty-album');
      art.append(glyph('▧',''),node('span','','暂无照片'));
      return art;
    }
    const albumSelector=()=>({title:'摄像机',layout:'albums',key:'album-choice',draw(out){
      const row=node('div','album-choices');
      for(const [key,name,preferred] of [['inspiration','灵感相册',21],['personal','个人相册',2]]){
        const items=albums[key], cover=items[preferred]||items[0];
        const art=cover?image(cover.thumb||cover.src):emptyAlbum();
        row.append(artCard(name,items.length+' 张',art,()=>push(album(name,items)),{extra:'album-choice album-'+key,focus:key}));
      }
      out.append(row);
    }});


    function postArt(entry){
      if(entry.cover)return image(entry.cover);
      const card=node('div','post-art post-art-'+entry.color);
      card.append(node('span','',entry.topic),node('strong','',entry.label),node('span','',entry.platform));
      return card;
    }
    function player(name,url,poster){
      return {title:name,layout:'video',draw(out){
        const video=node('video','work-video');
        video.controls=true;
        video.playsInline=true;
        video.autoplay=true;
        video.preload='metadata';
        if(poster)video.poster=poster;
        video.src=url;
        video.addEventListener('error',()=>{
          if(video.isConnected)video.replaceWith(warning('视频暂时无法播放'));
        });
        out.append(video);
        cleanup=()=>{
          video.pause();
          video.removeAttribute('src');
          video.load();
        };
      }};
    }
    function entryScreen(entry){
      if(entry.video)return player(entry.title,entry.video,entry.cover);
      return {title:entry.title,layout:'post-view',draw(out){
        const media=node('div','post-view-media');
        media.append(postArt(entry));
        const copy=node('div','post-view-copy');
        copy.append(node('p','work-kicker',entry.platform+' · '+entry.topic),node('p','',entry.summary));
        if(entry.coverNote)copy.append(node('small','muted',entry.coverNote));
        copy.append(link(entry.format==='图文'?'去原平台看复盘 ↗':'去原平台观看 ↗',entry.url,'work-button work-primary'));
        out.append(media,copy);
      }};
    }
    function phone(){
      return {title:'发布记录',layout:'phone',draw(out){
        const profile=node('div','works-profile');
        profile.append(node('div','works-avatar','冉'),node('div','works-name'));
        profile.lastChild.append(node('strong','','冉红鑫'),node('small','',posts.length+' 个发布记录'));
        const heading=node('h3','works-heading','我的作品');
        const grid=node('div','phone-feed');
        for(const [index,entry] of posts.entries()){
          const tile=button('',()=>push(entryScreen(entry)),'post-card');
          tile.dataset.focus='post-'+index;
          const media=node('div','post-card-media');
          media.append(postArt(entry));
          const type=node('span','post-type',entry.format||'视频');
          media.append(type);
          const caption=node('div','post-card-copy');
          caption.append(node('strong','',entry.title),node('small','',entry.platform));
          tile.append(media,caption);
          grid.append(tile);
        }
        out.append(profile,heading,grid);
      }};
    }

    function photoGrid(project){
      return {title:project.title,layout:'projects',draw(out){
        const grid=node('div','project-grid');
        project.photos.forEach((item,index)=>{
          const tile=button('',()=>push(album(project.title,project.photos,index,'project-photo')),'project-tile');
          tile.dataset.focus='photo-'+index;
          tile.append(image(item.src,'',true),node('strong','',item.title));
          grid.append(tile);
        });
        out.append(grid);
      }};
    }
    function projectScreen(project){
      if(project.id==='06')return winter();
      return {title:project.title,layout:'project-detail',draw(out){
        const intro=node('div','project-intro');
        const copy=node('div','project-copy');
        if(project.cover)intro.append(image(project.cover,project.title));
        else if(project.id==='07')intro.append(postArt(posts[0]));
        copy.append(node('p','work-kicker',project.kind),node('p','',project.summary));
        if(project.award)copy.append(node('p','project-award',project.award));
        if(project.role)copy.append(node('p','muted',project.role));
        intro.append(copy);
        out.append(intro);

        const actions=node('div','work-actions');
        for(const [caption,url] of project.videos||[])actions.append(button(caption,()=>push(player(project.title+' · '+caption,url,project.cover))));
        for(const entry of project.links||[])actions.append(project.id==='07'?
          button(entry.label,()=>push(entryScreen(entry))):link(entry.title+' ↗',entry.url));
        if(project.photos)actions.append(button('查看作品图',()=>push(photoGrid(project))));
        if(project.story)actions.append(button('打开分镜本',()=>push(album('阿影 · 分镜本',story,0,'story'))));
        if(actions.childElementCount)out.append(actions);
      }};
    }
    function projectPicker(){
      return {title:'项目预览',layout:'projects',key:'projects',draw(out){
        for(const category of ['影视与影像','数据与交互','文化与设计','传播与运营']){
          const section=node('section','project-section');
          section.append(node('h3','',category));
          const grid=node('div','project-grid');
          for(const project of projects.filter(item=>item.category===category)){
            const tile=button('',()=>push(projectScreen(project)),'project-tile');
            tile.dataset.focus='project-'+project.id;
            tile.append(project.cover?image(project.cover,'',true):postArt(posts[0]),node('strong','',project.title));
            grid.append(tile);
          }
          section.append(grid);out.append(section);
        }
        const section=node('section','project-section');
        section.append(node('h3','','网页实验'));
        const grid=node('div','project-grid experiment-grid');
        for(const item of experiments){
          const tile=link('',item.url,'project-tile experiment-tile');
          tile.append(image(item.cover,'',true),node('strong','',item.title),node('p','',item.summary));
          grid.append(tile);
        }
        section.append(grid);out.append(section);
      }};
    }
    function bookScreen(book){
      return {title:book.title,layout:'reading-note',draw(out){
        const layout=node('div','reading-layout');
        layout.append(image(book.cover,book.title));
        const entry=node('div','reading-copy');
        const publicNote=node('section','reading-excerpt');
        const [source,url,note]=book.note;
        publicNote.append(node('h3','','阅读摘记'),node('p','',note),link(source+' ↗',url,'reading-source'));
        entry.append(publicNote);
        const personal=node('section','reading-personal');
        personal.append(node('h3','','个人笔记'));
        const notes=albums.notes?.[book.id];
        if(notes){
          for(const line of notes.split(/\r?\n/).filter(Boolean)){
            personal.append(node(/^#{1,6}\s+/.test(line)?'h4':'p','',line.replace(/^#{1,6}\s+/,'').replace(/\*\*([^*]+)\*\*/g,'$1')));
          }
        }else personal.append(node('p','muted','待补充'));
        entry.append(personal);
        layout.append(entry);out.append(layout);
      }};
    }

    function open(id){
      if(root.open)return false;
      let screen;
      if(id==='computer')screen=desktop();
      if(id==='camera')screen=albumSelector();
      if(id==='phone')screen=phone();
      if(id==='story')screen=album('阿影 · 分镜本',story,0,'story');
      if(id.startsWith('project-')){
        const project=projects.find(item=>item.id===id.slice(8));
        if(project)screen=projectScreen(project);
      }
      if(id.startsWith('book-')){
        const book=books.find(item=>item.id===Number(id.slice(5)));
        if(book)screen=bookScreen(book);
      }
      if(!screen)return false;
      previousFocus=document.activeElement;
      root.showModal();
      push(screen);
      return true;
    }
    return {open,close,get opened(){return root.open;}};
  };
})();
