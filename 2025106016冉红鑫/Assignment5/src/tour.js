(() => {
  'use strict';
  const W=window.Alpine;
  const storageKey='alpine-tour-intro-seen';
  const steps={
    season:[1,'先看山谷','点一个季节，看看山谷怎么变'],
    meadow:[2,'走向木屋','点「去小径」，到草甸小径'],
    trail:[2,'走向木屋','点光点，沿小径走到木屋'],
    door:[3,'打开房门','点木门进入工作室'],
    desk:[4,'看看作品','点「书桌前」，走过去坐下'],
    computer:[4,'看看作品','点老电脑，再点「项目预览」'],
    camera:[5,'试试相机','选一本相册，点右箭头翻一张'],
    finish:[6,'小屋留言','可以试试点点别的，开启你的自由探索模式！']
  };

  W.guidedTour=function guidedTour({reset,meadow,leave,stop}) {
    const $=id=>document.getElementById(id);
    const stage=$('stage'), dock=$('tour-dock'), panelDock=$('tour-panel-dock');
    const card=$('tour-card'), entry=$('tour'), quit=$('tour-stop');
    const instruction=$('tour-instruction'), progress=$('tour-progress'), actions=$('tour-actions');
    const primary=$('tour-primary'), secondary=$('tour-secondary');
    let step='', pending='', panelOpen=false, screen='', projectsSeen=false, albumSeen=false;
    let seen=false;
    try{seen=localStorage.getItem(storageKey)==='1';}catch{}

    function remember(){
      seen=true;
      try{localStorage.setItem(storageKey,'1');}catch{}
    }
    function render(){
      const active=Boolean(steps[step]);
      stage.dataset.tour=step;
      stage.toggleAttribute('data-tour-moving',Boolean(pending));
      entry.setAttribute('aria-expanded',String(Boolean(step)));
      const inPanel=active&&panelOpen;
      if(inPanel&&card.parentNode!==panelDock)panelDock.append(card);
      if(!inPanel&&card.parentNode!==dock)dock.append(card);
      dock.hidden=!step||inPanel;
      quit.hidden=!active;
      panelDock.dataset.cue=(step==='computer'&&!projectsSeen&&screen==='desktop')||
        (step==='camera'&&!albumSeen&&(screen==='album-choice'||screen==='album'))?screen:'';
      if(!step)return;
      const welcome=step==='welcome';
      progress.textContent=welcome?(seen?'场景导览':'初次到访'):steps[step][0]+' / 6 · '+steps[step][1];
      let prompt=welcome?'选一种方式开始探索':steps[step][2];
      if(pending==='season')prompt='等镜头回到山谷';
      if(pending==='trail')prompt='等镜头落在草甸小径';
      if(pending==='door')prompt='等镜头走到石阶前';
      if(pending==='desk')prompt='等房门打开，进入工作室';
      if(pending==='computer')prompt='等走到书桌前、拉开椅子并坐稳';
      if(step==='computer'&&inPanel){
        if(screen==='desktop'&&!projectsSeen)prompt='点「项目预览」';
        else if(projectsSeen)prompt='看完后，关闭电脑面板';
        else prompt='返回电脑桌面，点「项目预览」';
      }
      if(step==='camera'&&inPanel){
        if(albumSeen)prompt='看完后，关闭相册面板';
        else if(screen==='album-choice')prompt='选一本相册';
        else if(screen==='album')prompt='点右箭头翻一张';
      }
      instruction.textContent=prompt;
      actions.hidden=!(welcome||(step==='meadow'&&!pending)||step==='finish');
      primary.textContent=welcome?'跟着导览走':step==='finish'?'再待一会儿':'去小径';
      secondary.hidden=step==='meadow';
      secondary.textContent=step==='finish'?'出去看看':'自由探索';
    }
    function set(next){
      pending='';
      step=next;
      render();
    }
    function dismiss(){
      if(pending)stop();
      set('');
      if(panelOpen)$('work-close').focus({preventScroll:true});
      else entry.focus({preventScroll:true});
    }
    function moving(from,to){
      if(step!==from||pending)return;
      pending=to;
      render();
    }
    function start(){
      set('season');
      if(reset())moving('season','season');
      quit.focus({preventScroll:true});
    }
    function complete(outside){
      remember();
      dismiss();
      if(outside)leave();
    }

    entry.addEventListener('click',()=>{
      if(step){dismiss();return;}
      set('welcome');
      primary.focus({preventScroll:true});
    });
    quit.addEventListener('click',dismiss);
    primary.addEventListener('click',()=>{
      if(step==='welcome')start();
      else if(step==='meadow'){
        moving('meadow','trail');
        meadow();
      }else if(step==='finish')complete(false);
    });
    secondary.addEventListener('click',()=>complete(step==='finish'));
    return {
      get active(){return Boolean(steps[step]);},
      get target(){return pending?'':step;},
      showIntro(){if(!seen&&!step)set('welcome');},
      dismiss,
      moving,
      arrived(location){
        if(pending===location)set(location);
      },
      deskSettled(){
        if(step==='desk')set('computer');
      },
      deskInterrupted(){
        if(step==='desk'&&pending==='computer')set('desk');
      },
      seasonChanged(){
        if(step==='season'&&!pending)set('meadow');
      },
      panelChanged(key,count){
        if(!panelOpen){
          projectsSeen=false;
          albumSeen=false;
        }
        panelOpen=true;
        screen=key;
        if(step==='computer'&&key==='projects')projectsSeen=true;
        if(step==='camera'&&key==='album'&&count<=1)albumSeen=true;
        if(steps[step])render();
      },
      albumTurned(direction){
        if(step==='camera'&&direction>0&&!albumSeen){
          albumSeen=true;
          render();
        }
      },
      panelClosed(){
        panelOpen=false;
        screen='';
        if(step==='computer'&&projectsSeen)set('camera');
        else if(step==='camera'&&albumSeen){
          set('finish');
          primary.focus({preventScroll:true});
        }
        else if(steps[step])render();
      }
    };
  };
})();
