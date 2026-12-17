(() => {
  'use strict';

  const T = window.THREE;
  const W = window.Alpine;
  const { color, mix, clamp, smooth, random } = W;
  const $ = (id) => document.getElementById(id);
  const stage = $('stage'), viewport = $('viewport'), sky = $('sky');
  const loading = $('loading'), status = $('season-note');
  const choices = [...document.querySelectorAll('.season')];
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const coarsePointer = matchMedia('(pointer: coarse)');
  const compact = innerWidth <= 720 || (coarsePointer.matches &&
    ((navigator.hardwareConcurrency || 4) <= 6 || (navigator.deviceMemory || 4) <= 4));
  const seasons = {
    spring: {
      note:'融雪顺着石缝流下，坡脚长出新草。',
      skyTop:'#a7c8d0',skyBottom:'#e6ead5', haze:'#9ab1a1', cloud:'#fff9e7',
      lawnLow:'#48763e',lawnHigh:'#adc875',dirt:'#9f805e',snowTint:'#c8dfeb',snowLine:3.55,snowField:0,thaw:.95,wet:.86,
      grass:'#d2eca1',grassScale:.66,flowers:[0,.55,.51], foliage:'#87a760',foliage2:'#a3bf72',canopy:.72,
      sun:'#fff3d5',sunHeight:14,sunStrength:2.02,ambient:'#d7eef1',ambientStrength:1.82, winter:0,autumn:0, glow:.20, clouds:.81
    },
    summer: {
      note:'牧草正盛，野花沿着小径开放。',
      skyTop:'#80b6cb',skyBottom:'#e1ead2',haze:'#93b2a0',cloud:'#fffbea',
      lawnLow:'#47723e',lawnHigh:'#a3ba64',dirt:'#c3a47a',snowTint:'#c7dfec',snowLine:5.09,snowField:0,thaw:0,wet:0,
      grass:'#f1f5c6',grassScale:1,flowers:[1,1,1],foliage:'#799a44',foliage2:'#88a753',canopy:1,
      sun:'#ffefcf',sunHeight:18,sunStrength:2.25,ambient:'#d9eef1',ambientStrength:1.77,winter:0,autumn:0,glow:.10,clouds:.73
    },
    autumn: {
      note:'暖阳穿过林梢，山坡染成蜂蜜色。',
      skyTop:'#98aebe',skyBottom:'#f1dfb4',haze:'#b7a68f',cloud:'#fff0d8',
      lawnLow:'#866035',lawnHigh:'#c2a15a',dirt:'#b99161',snowTint:'#c6d9e3',snowLine:4.72,snowField:0,thaw:0,wet:.07,
      grass:'#e8b467',grassScale:.77,flowers:[.11,.07,.04],foliage:'#d28e33',foliage2:'#aa4933',canopy:.89,
      sun:'#ffd39a',sunHeight:7.0,sunStrength:2.45,ambient:'#f4dfd1',ambientStrength:1.49,winter:0,autumn:1,glow:.32,clouds:.67
    },
    winter: {
      note:'细雪落在屋瓦上，窗里留着一盏暖灯。',
      skyTop:'#91a9bf',skyBottom:'#e4eced',haze:'#a0b4be',cloud:'#f7fbfb',
      lawnLow:'#7e8067',lawnHigh:'#aeaa7e',dirt:'#a29884',snowTint:'#bdd5e8',snowLine:1.48,snowField:1.12,thaw:0,wet:0,
      grass:'#a89873',grassScale:0,flowers:[0,0,0],foliage:'#867d59',foliage2:'#8c725d',canopy:0,
      sun:'#e3efff',sunHeight:11,sunStrength:1.45,ambient:'#cee4ff',ambientStrength:2.05,winter:1,autumn:0,glow:1,clouds:1
    }
  };
  for (const state of Object.values(seasons)) {
    for (const [key, value] of Object.entries(state)) {
      if (typeof value === 'string' && value.startsWith('#')) state[key] = color(value);
    }
  }

  function blend(from, to, t) {
    const result = {};
    for (const [key, a] of Object.entries(from)) {
      const b = to[key];
      if (a?.isColor) result[key] = a.clone().lerp(b,t);
      else if (Array.isArray(a)) result[key] = a.map((value,i)=>mix(value,b[i],t));
      else result[key] = typeof a === 'number' ? mix(a,b,t) : b;
    }
    return result;
  }

  function createSky() {
    const ctx = sky.getContext('2d', { alpha:false });
    const paintNight=W.nightSky(ctx);
    const r = random(347);
    const clouds = [];
    const wisps = [
      [.19,.16,.57,.81], [.63,.103,.73,.61], [.92,.218,.50,.78], [.12,.325,.44,.50],
      [.38,.36,.46,.78], [.76,.41,.52,.54], [.49,.196,.35,.58], [1.11,.34,.53,.72]
    ];
    for (const [x,y,size,tone] of wisps) {
      const sheet=document.createElement('canvas');
      sheet.width=480;
      sheet.height=137;
      const c=sheet.getContext('2d');
      for(let i=0;i<67;i++) {
        const xx=32+r()*413;
        const phase=Math.sin((xx-32)/413*Math.PI);
        const yy=88-phase*21+(r()-.5)*67*phase;
        const w=12+r()*65, h=5+r()*21*phase, a=(.06+r()*.24)*Math.pow(phase,.65);
        c.save();
        c.translate(xx,yy);
        c.scale(w,h);
        const wash=c.createRadialGradient(0,0,.06,0,0,1);
        wash.addColorStop(0,'rgba(255,255,255,'+a+')');
        wash.addColorStop(.51,'rgba(255,255,255,'+(a*.72)+')');
        wash.addColorStop(1,'rgba(255,255,255,0)');
        c.fillStyle=wash;
        c.fillRect(-1,-1,2,2);
        c.restore();
      }
      clouds.push({x,y,size,tone,sheet});
    }
    const grain=document.createElement('canvas');
    grain.width=grain.height=164;
    const g=grain.getContext('2d');
    const image=g.createImageData(164,164);
    for(let i=0;i<image.data.length;i+=4){
      const k=r()<.56?255:45;
      image.data[i]=image.data[i+1]=image.data[i+2]=k;
      image.data[i+3]=Math.floor(r()*22);
    }
    g.putImageData(image,0,0);
    const grainPattern=ctx.createPattern(grain,'repeat');
    let tint='';
    return (w,h,state,time,camera,night) => {
      ctx.setTransform(sky.width/w,0,0,sky.height/h,0,0);
      const wash=ctx.createLinearGradient(0,0,w*.08,h);
      wash.addColorStop(0,state.skyTop.getStyle());
      wash.addColorStop(.64,state.skyTop.clone().lerp(state.skyBottom,.72).getStyle());
      wash.addColorStop(1,state.skyBottom.getStyle());
      ctx.fillStyle=wash;
      ctx.fillRect(0,0,w,h);
      paintNight(w,h,camera,night);
      const newTint = state.cloud.getStyle();
      for (const cloud of clouds) {
        if (newTint!==tint) {
          const c=cloud.sheet.getContext('2d');
          c.globalCompositeOperation='source-in';
          c.fillStyle=newTint;
          c.fillRect(0,0,480,137);
          c.globalCompositeOperation='source-over';
        }
        const width=Math.max(w*.46,h*.52)*cloud.size;
        ctx.globalAlpha=cloud.tone*state.clouds;
        const drift = (time*1.32)/(w+width);
        const px = ((cloud.x+drift + .22) % 1.44) - .22;
        ctx.drawImage(cloud.sheet,px*w-width*.50,h*cloud.y-width*.13,width,width*.285);
      }
      tint=newTint;
      ctx.globalAlpha=.13;
      ctx.fillStyle=state.haze.getStyle();
      for (let layer=0;layer<3;layer++) {
        const y=h*(.745+layer*.061), offset=layer*151;
        ctx.beginPath();
        ctx.moveTo(0,h);
        for(let x=0;x<=w+12;x+=12) {
          const a=(x+offset)/w;
          const yy=y+h*(Math.sin(a*10+layer)*.029+Math.sin(a*25+layer*.79)*.013+Math.sin(a*43)*.006);
          ctx.lineTo(x,yy);
        }
        ctx.lineTo(w,h);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha=.48;
      ctx.fillStyle=grainPattern;
      ctx.fillRect(0,0,w,h);
      ctx.globalAlpha=1;
    };
  }

  function weather(scene, cabin) {
    const r=random(996);
    const count=compact?390:700;
    const coordinates=new Float32Array(count*3);
    const flakes=Array.from({length:count},()=>[(r()-.5)*37,r()*19,(r()-.36)*43,.22+r()*.44,r()*6.28]);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(coordinates,3).setUsage(T.DynamicDrawUsage));
    const shader=new T.ShaderMaterial({
      uniforms:{opacity:{value:0},pixelRatio:{value:1}},
      vertexShader:`
        uniform float pixelRatio;
        varying float flake;
        void main(){
          flake=fract(sin(dot(position.xz,vec2(127.1,311.7)))*43758.5453);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          gl_PointSize=(1.6+flake*2.)*pixelRatio;
        }`,
      fragmentShader:`
        varying float flake;
        uniform float opacity;
        void main(){
          float d=length(gl_PointCoord-.5);
          gl_FragColor=vec4(.96,.99,1.,(1.-smoothstep(.12,.51,d))*(.35+flake*.48)*opacity);
          #include <colorspace_fragment>
        }`,
      transparent:true,depthWrite:false
    });
    const points=new T.Points(geo,shader);
    points.frustumCulled=false;
    scene.add(points);

    const leafGeom=W.geometry([0,0,-.12,.055,.016,-.018,0,.029,.10, 0,0,-.12,0,.029,.10,-.049,-.008,.005]);
    const leafMat=W.surface({ side:T.DoubleSide });
    const leaves=W.instances(scene,leafGeom,leafMat,compact?23:44);
    leaves.frustumCulled=false;
    const drafts=Array.from({length:leaves.count},(_,i)=>{
      const seed=[r()*17,r()*17,r()*6.28,.55+r()*.65];
      leaves.setColorAt(i,color('#f4b453').lerp(color('#99482b'),r()));
      return seed;
    });
    const {bounds,threshold}=cabin;
    const inCabin=(x,y,z)=>x>bounds.left && x<bounds.right && z>bounds.back && z<bounds.near && y<threshold.y+4.0;

    return (time, state,pixelRatio) => {
      points.visible=state.winter>.015;
      shader.uniforms.opacity.value=state.winter;
      shader.uniforms.pixelRatio.value=pixelRatio;
      if (points.visible) {
        for(let i=0;i<flakes.length;i++){
          const [x,y,z,s,a]=flakes[i];
          coordinates[i*3]=x+Math.sin(time*.53+a)*.45;
          coordinates[i*3+1]=((y-time*s)%19+19)%19-.22;
          coordinates[i*3+2]=z+Math.cos(time*.28+a)*.25;
          if (inCabin(coordinates[i*3],coordinates[i*3+1],coordinates[i*3+2])) coordinates[i*3+1]=-30;
        }
        geo.attributes.position.needsUpdate=true;
      }
      leaves.visible=state.autumn>.018;
      if (leaves.visible) {
        for(let i=0;i<drafts.length;i++){
          const [a,b,phase,s]=drafts[i];
          const x=((a+time*s*.46)%17)-8.5, z=((b+time*s*.26)%14)-4.8;
          const y=W.height(x,z)+.09+((a+18-(time*s*.22)%3)%3)*.54;
          const scale=inCabin(x,y,z)?0:state.autumn*s*(.76+.24*Math.sin(time+phase));
          W.put(leaves,i,x,y+.07*Math.sin(time*2+phase),z,scale,scale,scale,time*s+phase,Math.sin(time*2+phase)*2.5);
        }
        leaves.instanceMatrix.needsUpdate=true;
      }
    };
  }

  let renderer;
  try {
    renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:compact?'low-power':'high-performance'});
  } catch {
    loading.textContent='这台设备暂时无法启动三维场景。请在支持 WebGL 2 的浏览器中打开。';
    stage.setAttribute('aria-busy','false');
    for (const button of document.querySelectorAll('.toolbar button')) button.disabled=true;
    return;
  }
  renderer.setClearColor(0,0);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.04;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.domElement.setAttribute('aria-hidden','true');
  viewport.append(renderer.domElement);

  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(43,1,.035,120);
  scene.fog=new T.FogExp2('#b1c5c6',.0107);
  const sun=new T.DirectionalLight('#fff3db',2.1);
  sun.target.position.set(0,0,-.15);
  sun.castShadow=true;
  sun.shadow.mapSize.set(compact?1024:2048,compact?1024:2048);
  Object.assign(sun.shadow.camera,{left:-12.4,right:12.4,top:14.4,bottom:-14.4,near:.1,far:53});
  sun.shadow.bias=-.00034;
  sun.shadow.normalBias=.022;
  sun.shadow.intensity=.88;
  sun.shadow.autoUpdate=false;
  sun.shadow.needsUpdate=true;
  const hemi=new T.HemisphereLight('#d6ebf4','#75654e',1.65);
  scene.add(sun,sun.target,hemi);

  const terrain=W.ground(scene,compact);
  const cabin=W.cabin(scene);
  const studio=W.buildStudio(cabin);
  const fences=W.fence(scene,cabin.snow);
  const dryWall=W.drywall(scene,cabin.snow);
  const landmarks=W.landmarks(scene,cabin.snow,compact);
  const updateCat=W.companion(scene);
  const deciduous=W.deciduous(scene);
  const breeze={value:0}, grassGrowth={value:1};
  const flora=W.grow(scene,compact,breeze,grassGrowth);
  const rocks=W.makeRocks(scene,compact);
  const prints=W.footprints(scene);
  const updateWeather=weather(scene,cabin);
  const paintSky=createSky();

  const glassCool=color('#689290'), glassWarm=color('#ffc675');
  const windowAmber=color('#ffe0ab');
  const daylightTint=color('#fff1d9'), cabinAmber=color('#ffce94');
  const dayBounce=color('#75654e'), moonBounce=color('#535e88');
  const moonlight=color('#c3d7ff'), moonAmbient=color('#a8bce8');
  const nightTop=color('#071429'), nightBottom=color('#283e5d'), nightCloud=color('#4e6285');
  const atmosphere={skyTop:new T.Color(),skyBottom:new T.Color(),haze:new T.Color(),cloud:new T.Color(),clouds:0};
  function applyLighting(state,night) {
    atmosphere.skyTop.copy(state.skyTop).lerp(nightTop,night);
    atmosphere.skyBottom.copy(state.skyBottom).lerp(nightBottom,night);
    atmosphere.haze.copy(state.haze).lerp(nightBottom,night);
    atmosphere.cloud.copy(state.cloud).lerp(nightCloud,night);
    atmosphere.clouds=mix(state.clouds,.34,night);
    scene.fog.color.copy(atmosphere.skyTop).lerp(atmosphere.skyBottom,mix(.63,.77,night));
    sun.position.set(mix(-9.8,W.moonDirection.x*30,night),mix(state.sunHeight,10,night),mix(9.8,W.moonDirection.z*26,night));
    sun.color.copy(state.sun).lerp(moonlight,night);
    sun.intensity=mix(state.sunStrength,.70+state.winter*.08,night);
    sun.shadow.intensity=mix(.88,.63,night);
    sun.shadow.needsUpdate=true;
    hemi.color.copy(state.ambient).lerp(moonAmbient,night);
    hemi.groundColor.copy(dayBounce).lerp(moonBounce,night);
    hemi.intensity=mix(state.ambientStrength,.66+state.winter*.12,night);
    cabin.daylight.intensity=mix(.35+state.sunStrength*.58+state.glow*.65,1.95,night);
    cabin.daylight.color.copy(state.ambient).lerp(daylightTint,.56).lerp(cabinAmber,night);
    cabin.warmWindow.color.copy(glassCool).lerp(glassWarm,state.glow*.94).lerp(windowAmber,night);
    cabin.warmWindow.opacity=mix(.12+state.glow*.29,.47,night);
  }
  const snowPines=color('#fffef7'), greenPines=color('#597360');
  const straw=color('#9c8654'), stubble=color('#b6b289');
  const scratchColor=color('#ffffff');
  function applySeason(state) {
    for (const [key, uniform] of Object.entries(terrain)) {
      if (state[key]?.isColor) uniform.value.copy(state[key]);
      else uniform.value=state[key];
    }
    cabin.snow.opacity=state.winter;
    grassGrowth.value=state.grassScale;
    flora.grass.visible=state.grassScale>.045;
    flora.grassMat.color.copy(state.grass);
    flora.winterGrass.visible=state.winter>.36;
    flora.winterGrass.material.color.copy(stubble).lerp(straw,state.winter);
    flora.pineSnow.visible=state.winter>.03;
    flora.pineSnow.material.color.copy(greenPines).lerp(snowPines,state.winter);
    prints.visible=state.winter>.23;
    prints.material.opacity=state.winter*.70;
    rocks.visible=state.winter+state.thaw>.05;
    rocks.material.opacity=state.winter*.90+state.thaw*.41;
    deciduous.foliage.visible=state.canopy>.025;
    deciduous.winterFoliage.visible=state.winter>.08;
    deciduous.winterFoliage.material.opacity=state.winter*.80;
    for (let i=0;i<deciduous.lobes.length;i++) {
      const [x,y,z,b,s,yaw,second]=deciduous.lobes[i];
      scratchColor.copy(second?state.foliage2:state.foliage).lerp(state.foliage2,s*.45);
      scratchColor.multiplyScalar(.78+s*.38);
      deciduous.foliage.setColorAt(i,scratchColor);
      const scale=b*state.canopy;
      W.put(deciduous.foliage,i,x,y,z,scale,scale*.80,scale*.98,yaw);
    }
    deciduous.foliage.instanceColor.needsUpdate=true;
    deciduous.foliage.instanceMatrix.needsUpdate=true;
    for (let t=0;t<flora.flowersets.length;t++) {
      const {mesh,list}=flora.flowersets[t];
      const strength=state.flowers[t];
      mesh.visible=strength>.018;
      for(let i=0;i<list.length;i++){
        const [x,y,z,sx,sy,sz,yaw]=list[i];
        const variation=(i*.6180339887)%1;
        const a=smooth(strength,variation*.72,Math.min(1,variation*.72+.24));
        W.put(mesh,i,x,y,z,sx*a,sy*a,sz*a,yaw);
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
    cabin.snow.visible=state.winter>.005;
    landmarks.season(state);
  }

  const rig=W.cameraRig(camera,cabin,()=>motionPreference.matches,[...fences,dryWall,...landmarks.barriers],studio);
  const tour=W.guidedTour({
    reset(){
      showPanel(false,false);
      if(rig.location==='outside'&&rig.preset==='aerial'&&!rig.nearGround()&&!rig.moving)return false;
      beginMove(rig.reset);
      return true;
    },
    meadow(){beginMove((now)=>rig.setView('meadow',now));},
    leave(){beginMove(rig.exit);},
    stop(){rig.stopMove();}
  });
  const workPanels=W.studioPanels($('workspace-dialog'),{
    screenChanged:tour.panelChanged,albumTurned:tour.albumTurned,
    closed(){
      tour.panelClosed();
      sceneControls(animationTime);
    }
  });
  const stylePicker=$('studio-style'), studioTarget=$('studio-target'), studioBar=$('studio-bar');
  const tourPoint=$('tour-point');
  const desk=studio.poses.find(point=>point.id==='desk');
  const doorSpot=studio.poses.find(point=>point.id==='door').world;
  const guidedObjects={computer:studio.targets.find(item=>item.id==='computer'),camera:studio.targets.find(item=>item.id==='camera')};
  const studioKeys=new Set();
  let studioHover=null, studioCandidate=null;
  const stylePickers=[stylePicker,$('work-style')];
  for(const picker of stylePickers){
    picker.value=studio.style;
    picker.addEventListener('change',()=>{
      studio.setStyle(picker.value,performance.now()/1000);
      for(const other of stylePickers)other.value=studio.style;
    });
  }
  const studioPins=studio.poses.map((point)=>{
    function action(){goToStudioPoint(point);}
    function button(group,cls){
      const item=document.createElement('button');
      item.type='button';item.className=cls;item.textContent=point.name;
      item.dataset.studioPose=point.id;
      item.addEventListener('click',action);group.append(item);
      return item;
    }
    button($('studio-nav'),'');
    return {point,button:button($('studio-points'),'studio-pin')};
  });
  const viewNames={aerial:'山谷鸟瞰',meadow:'草甸小径',cabin:'牧屋侧景',peaks:'雪峰远眺',
    pond:'雪峰倒影',grove:'落叶松林',pasture:'山坡牧场'};
  const seasonNames={spring:'春季',summer:'夏季',autumn:'秋季',winter:'冬季'};
  const views=$('views'), panel=$('view-panel'), viewLabel=$('view-label');
  const toolbar=views.closest('.toolbar');
  const viewFade=$('view-fade');
  const viewChoices=[...panel.querySelectorAll('.preset')];
  const walkButton=$('walk'), enterButton=$('enter'), exitButton=$('exit'), photo=$('photo');
  const quietButton=$('quiet'), reveal=$('reveal');
  const glows=[.038,.20,.36,.50,.65].map((t)=>{
    const point=W.trail.getPointAt(t);
    const dot=document.createElement('i');
    dot.className='guide';
    $('trail-lights').append(dot);
    return {t,dot,position:new T.Vector3(point.x,W.height(point.x,point.y)+.048,point.y)};
  });
  const projected=new T.Vector3(), markerPosition=new T.Vector3();
  const cameraForward=new T.Vector3(), toMarker=new T.Vector3(), screen=new T.Vector2();
  const ray=new T.Raycaster();
  let width=1,height=1,pixelRatio=1,skyDirty=true;
  let active='summer', current=seasons.summer, from=current, target=current, start=0, changing=false;
  const lightChoices=[...document.querySelectorAll('.daylight-switch button')];
  let night=0, lightFrom=0, lightTarget=0, lightStart=null;
  let quiet=false, activeGuide=null, tourAction=null, toastTimer;
  let shownPreset,shownLocation,shownFade=0;

  function resize() {
    width=stage.clientWidth;
    height=stage.clientHeight;
    pixelRatio=Math.min(devicePixelRatio||1,compact?1.5:1.75,Math.sqrt(2400000/(width*height)));
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width,height,false);
    const backgroundRatio=Math.min(pixelRatio,1.25);
    sky.width=Math.round(width*backgroundRatio);
    sky.height=Math.round(height*backgroundRatio);
    rig.resize(width,height);
    skyDirty=true;
  }

  function project(point) {
    if(toMarker.subVectors(point,camera.position).dot(cameraForward)<=0) return false;
    projected.copy(point).project(camera);
    return Math.abs(projected.x)<1 && Math.abs(projected.y)<1 && projected.z>-1 && projected.z<1;
  }
  function place(element,x,y) {
    element.style.setProperty('--x',x+'px');
    element.style.setProperty('--y',y+'px');
  }
  function placeAction(element,point,fallback) {
    const visible = project(point);
    const margin=Math.min(107,width*.29);
    const limit=height-(width<=690?108:74);
    if (!visible && !fallback) {
      element.hidden=true;
      return;
    }
    element.hidden=false;
    place(element,visible?clamp((projected.x*.5+.5)*width,margin,width-margin):width*.5,
      visible?clamp((.5-projected.y*.5)*height,100,limit):limit);
  }
  function sceneControls(time) {
    const {preset,location,moving}=rig;
    if(shownFade!==rig.fade) {
      shownFade=rig.fade;
      viewFade.style.opacity=String(shownFade);
    }
    const near=rig.nearGround();
    stage.toggleAttribute('data-near',near);
    stage.toggleAttribute('data-moving',moving);
    if(shownPreset!==preset || shownLocation!==location) {
      shownPreset=preset;
      shownLocation=location;
      stage.dataset.view=preset;
      stage.dataset.location=location;
      const labels={door:'牧屋门前',inside:'山间工作室',walking:'沿小径前往牧屋',entering:'进入小屋',exiting:'返回室外'};
      viewLabel.textContent=labels[location]||viewNames[preset];
      for (const button of viewChoices) button.setAttribute('aria-pressed',String(button.dataset.view===preset));
    }

    camera.getWorldDirection(cameraForward);
    activeGuide=null;
    let closest=Infinity;
    const canEnter=rig.canEnter();
    for(const guide of glows) {
      const distance=camera.position.distanceTo(guide.position);
      const show=!quiet && near && !moving && !canEnter && distance<10 &&
        W.pathDistance(camera.position.x,camera.position.z)<4.0 && project(guide.position);
      guide.dot.hidden=!show;
      if(!show) continue;
      place(guide.dot,(projected.x*.5+.5)*width,(.5-projected.y*.5)*height);
      guide.dot.style.setProperty('--scale',String(clamp(2.4/distance,.32,1.44)));
      guide.dot.style.setProperty('--alpha',String(.77+Math.sin(time*1.7-guide.t*5)*.14));
      if(distance<closest && guide.t<.64) {
        activeGuide=guide;
        closest=distance;
      }
    }
    if(activeGuide) {
      markerPosition.copy(activeGuide.position);
      markerPosition.y+=.19;
      placeAction(walkButton,markerPosition,false);
    } else walkButton.hidden=true;
    if(!quiet&&canEnter) placeAction(enterButton,cabin.doorCenter,true);
    else enterButton.hidden=true;
    const nearExit=Math.hypot(camera.position.x-doorSpot.x,camera.position.z-doorSpot.z)<.52;
    exitButton.hidden=quiet||location!=='inside'||moving||!nearExit;
    showStudio(location==='inside',moving);
    showTourPoint();
  }

  function showTourPoint(){
    tourAction=null;
    if(quiet||rig.moving||workPanels.opened){
      tourPoint.hidden=true;
      stage.removeAttribute('data-tour-point');
      return;
    }
    const step=tour.target;
    let point,label,action;
    if(step==='trail'&&activeGuide){
      const toolbarTop=toolbar.offsetTop;
      const cardBottom=$('tour-card').getBoundingClientRect().bottom;
      const guide=glows.find(g=>g.t<.64&&!g.dot.hidden&&project(g.position)&&
        (.5-projected.y*.5)*height<toolbarTop-24&&(.5-projected.y*.5)*height>cardBottom+24);
      if(guide){
        point=guide.position;
        label='沿小径走到木屋';
        action=()=>walkToCabin(guide);
      }
    }else if(step==='door'&&rig.canEnter()){
      point=cabin.doorCenter;
      label='打开木门';
      action=enterCabin;
    }else if(step==='desk'&&rig.location==='inside'&&studioPins.find(pin=>pin.point===desk).button.hidden){
      point=desk.look;
      label=desk.name;
      action=()=>goToStudioPoint(desk);
    }else if(guidedObjects[step]&&rig.location==='inside'){
      const item=guidedObjects[step];
      point=studio.targetPosition(item);
      label=item.name;
      if(camera.position.distanceTo(point)<=item.range)action=()=>activateStudio(item);
    }
    if(!action||!project(point)){
      tourPoint.hidden=true;
      stage.removeAttribute('data-tour-point');
      return;
    }
    const x=(projected.x*.5+.5)*width,y=(.5-projected.y*.5)*height;
    place(tourPoint,x,y);
    if(tourPoint.getAttribute('aria-label')!==label){
      tourPoint.setAttribute('aria-label',label);
      tourPoint.textContent=step==='desk'?label:'';
    }
    tourPoint.hidden=false;
    stage.setAttribute('data-tour-point','');
    tourAction=action;
  }
  tourPoint.addEventListener('click',()=>tourAction?.());

  function goToStudioPoint(point){
    if(workPanels.opened||rig.location!=='inside')return;
    beginMove((now)=>rig.goInside(point,now));
    if(point===desk){
      if(rig.moving)tour.moving('desk','computer');
      else if(rig.seated)tour.deskSettled();
    }else tour.deskInterrupted();
  }

  function studioPick(x,y) {
    const rect=viewport.getBoundingClientRect();
    screen.set(x==null?0:(x-rect.left)/rect.width*2-1,y==null?0:1-(y-rect.top)/rect.height*2);
    ray.setFromCamera(screen,camera);
    return studio.pick(ray);
  }

  function activateStudio(item) {
    if(!item||rig.moving||workPanels.opened)return;
    if(studio.activate(item.id))return;
    studioKeys.clear();
    rig.pauseIndoor();
    if(workPanels.open(item.id))showTourPoint();
  }
  studioTarget.addEventListener('click',()=>{
    if(studioCandidate)activateStudio(studioCandidate);
  });
  function showStudio(inside,moving) {
    studioBar.hidden=quiet||!inside;
    $('studio-points').hidden=quiet||!inside||moving||workPanels.opened;
    let item=null;
    if(inside&&!quiet&&!moving&&!workPanels.opened&&!pointers.size) {
      item=studioHover?studioPick(studioHover.x,studioHover.y):studioPick();
      for(const {point,button} of studioPins){
        const onScreen=project(point.world)&&projected.y>(width<700?-.60:-.77)&&camera.position.distanceTo(point.world)>1.48;
        button.hidden=!onScreen;
        if(onScreen)place(button,(projected.x*.5+.5)*width,(.5-projected.y*.5)*height);
      }
    } else {
      for(const {button} of studioPins)button.hidden=true;
    }
    studioCandidate=item;
    studio.highlight(inside&&!moving&&!workPanels.opened?(guidedObjects[tour.target]||item):item);
    studioTarget.hidden=!item;
    if(item){
      const p=studio.targetPosition(item);
      p.y+=item.hit.scale.y*.50;
      if(project(p))place(studioTarget,clamp((projected.x*.5+.5)*width,72,width-72),clamp((.5-projected.y*.5)*height-16,75,height-165));
      studioTarget.textContent=item.name+(studio.lit(item.id)!==undefined?(studio.lit(item.id)?' · 开':' · 关'):'');
    }
  }

  function chooseSeason(id) {
    if(id===active) return;
    active=id;
    from=current;
    target=seasons[id];
    start=performance.now();
    changing=true;
    stage.dataset.season=id;
    stage.dataset.transitioning='';
    status.textContent=target.note;
    $('season-title').textContent=seasonNames[id];
    for(const button of choices) button.setAttribute('aria-pressed',String(button.dataset.season===id));
  }

  function chooseLight(mode){
    const value=Number(mode==='night');
    if(value===lightTarget)return;
    lightFrom=night;
    lightTarget=value;
    lightStart=performance.now();
    stage.dataset.light=mode;
    stage.setAttribute('data-light-transition','');
    for(const button of lightChoices)button.setAttribute('aria-pressed',String(button.dataset.light===mode));
  }

  function showPanel(open,focus=true) {
    panel.hidden=!open;
    views.setAttribute('aria-expanded',String(open));
    if(focus) {
      if(open) (panel.querySelector('[aria-pressed=true]')||viewChoices[0]).focus();
      else views.focus();
    }
  }
  function setQuiet(value) {
    if(value&&tour.active)tour.dismiss();
    quiet=value;
    stage.toggleAttribute('data-quiet',quiet);
    quietButton.setAttribute('aria-pressed',String(quiet));
    reveal.hidden=!quiet;
    if(quiet) {
      showPanel(false,false);
      reveal.focus({preventScroll:true});
    } else quietButton.focus({preventScroll:true});
  }
  function showMessage(message) {
    const toast=$('message');
    toast.textContent=message;
    toast.hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>{toast.hidden=true;},1800);
  }
  function photograph() {
    const snapshot=document.createElement('canvas');
    const canvas=renderer.domElement;
    snapshot.width=canvas.width;
    snapshot.height=canvas.height;
    const context=snapshot.getContext('2d',{alpha:false});
    if(!context) return;
    // Render and copy in this event so the WebGL drawing buffer is still valid.
    paintSky(width,height,atmosphere,animationTime,camera,night);
    landmarks.reflect(renderer,scene,camera,performance.now(),true);
    renderer.render(scene,camera);
    context.drawImage(sky,0,0,snapshot.width,snapshot.height);
    context.drawImage(canvas,0,0);
    snapshot.toBlob((blob)=>{
      if(!blob) {
        showMessage('照片暂时无法保存，请再试一次。');
        return;
      }
      const url=URL.createObjectURL(blob);
      const link=document.createElement('a');
      link.href=url;
      link.download='below-the-snowline-'+active+'-'+Date.now()+'.png';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),120000);
      showMessage('山谷照片已导出');
    },'image/png');
  }
  function beginMove(action) {
    action(performance.now());
    sceneControls(animationTime);
  }
  function walkToCabin(guide=activeGuide) {
    if(!guide)return;
    beginMove((now)=>rig.walk(now,guide.t));
    if(rig.location==='walking')tour.moving('trail','door');
  }
  function enterCabin() {
    beginMove(rig.enter);
    if(rig.location==='entering')tour.moving('door','desk');
  }
  function clickScene(x,y) {
    if(!panel.hidden) showPanel(false,false);
    if(rig.location==='inside'){
      activateStudio(studioPick(x,y));
      return;
    }
    if(rig.canEnter()) {
      const rect=viewport.getBoundingClientRect();
      screen.set((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2);
      ray.setFromCamera(screen,camera);
      if(ray.intersectObjects([cabin.hit,cabin.frameHit],false).length){
        enterCabin();
        return;
      }
    }
    if(!activeGuide) return;
    for(const guide of glows) {
      if(guide.dot.hidden || guide.t>=.64) continue;
      const r=guide.dot.getBoundingClientRect();
      if(Math.hypot(x-r.x-r.width*.5,y-r.y-r.height*.5)<24){
        walkToCabin(guide);
        return;
      }
    }
  }

  choices.forEach((button)=>button.addEventListener('click',()=>chooseSeason(button.dataset.season)));
  lightChoices.forEach((button)=>button.addEventListener('click',()=>chooseLight(button.dataset.light)));
  viewChoices.forEach((button)=>button.addEventListener('click',()=>{
    beginMove((now)=>rig.setView(button.dataset.view,now));
    showPanel(false);
  }));
  views.addEventListener('click',()=>showPanel(panel.hidden));
  $('close-views').addEventListener('click',()=>showPanel(false));
  $('reset').addEventListener('click',()=>{showPanel(false,false);beginMove(rig.reset);});
  $('brand').addEventListener('click',(event)=>{event.preventDefault();beginMove(rig.reset);});
  photo.addEventListener('click',photograph);
  quietButton.addEventListener('click',()=>setQuiet(!quiet));
  reveal.addEventListener('click',()=>setQuiet(false));
  walkButton.addEventListener('click',()=>walkToCabin());
  enterButton.addEventListener('click',enterCabin);
  exitButton.addEventListener('click',()=>beginMove(rig.exit));
  document.addEventListener('keydown',(event)=>{
    if(event.key==='Escape'){
      if(event.defaultPrevented||workPanels.opened)return;
      if(quiet) setQuiet(false);
      else if(!panel.hidden) showPanel(false);
      else if(tour.active)tour.dismiss();
      else if(rig.location==='inside') beginMove(rig.exit);
    }
  });

  const pointers=new Map();
  let moved=false, pinched=false, distance=0, origin={x:0,y:0};
  const pointerDistance=()=>{
    const [a,b]=pointers.values();
    return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;
  };
  function markMove() {
    moved=true;
    viewport.dataset.dragging='';
  }
  viewport.addEventListener('pointerdown',(event)=>{
    if(workPanels.opened)return;
    if(event.pointerType==='mouse'&&event.button!==0) return;
    viewport.setPointerCapture(event.pointerId);
    const point={x:event.clientX,y:event.clientY};
    if(!pointers.size){ moved=false; pinched=false; origin=point; }
    pointers.set(event.pointerId,point);
    if(pointers.size>1){
      pinched=true;
      rig.stopRotation();
      delete viewport.dataset.dragging;
      distance=pointerDistance();
    }
  });
  viewport.addEventListener('pointermove',(event)=>{
    if(event.pointerType==='mouse')studioHover={x:event.clientX,y:event.clientY};
    const last=pointers.get(event.pointerId);
    if(!last) return;
    const point={x:event.clientX,y:event.clientY};
    pointers.set(event.pointerId,point);
    if(pointers.size>1) {
      const next=pointerDistance();
      if(distance>12&&next>12) rig.dolly(Math.log(next/distance)*6.8);
      distance=next;
      return;
    }
    if(!moved) {
      const dx=point.x-origin.x, dy=point.y-origin.y;
      const pixels=Math.hypot(dx,dy);
      if(pixels<=(pinched?9:5)) return;
      markMove();
      const ratio=(pixels-(pinched?9:0))/pixels;
      rig.rotate(dx*ratio,dy*ratio,event.pointerType);
    } else rig.rotate(point.x-last.x,point.y-last.y,event.pointerType);
  });
  viewport.addEventListener('pointerleave',(event)=>{if(event.relatedTarget!==studioTarget)studioHover=null;});
  studioTarget.addEventListener('pointerleave',()=>{studioHover=null;});
  function release(event) {
    if(!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    if(pointers.size===1) {
      [origin]=pointers.values();
      moved=false;
      distance=0;
    } else if(pointers.size>1) {
      distance=pointerDistance();
    } else {
      delete viewport.dataset.dragging;
      if(!moved&&!pinched&&event.type==='pointerup') clickScene(event.clientX,event.clientY);
      moved=false;
      pinched=false;
    }
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) viewport.addEventListener(type,release);
  viewport.addEventListener('wheel',(event)=>{
    event.preventDefault();
    const delta=event.deltaY*(event.deltaMode===1?15:event.deltaMode===2?height:1);
    if(pointers.size===0&&!workPanels.opened) rig.dolly(clamp(-delta*.0076,-1.55,1.55));
  },{passive:false});
  viewport.addEventListener('keydown',(event)=>{
    switch(event.key){
      case 'ArrowLeft': rig.rotate(27,0); break;
      case 'ArrowRight': rig.rotate(-27,0); break;
      case 'ArrowUp': rig.rotate(0,18); break;
      case 'ArrowDown': rig.rotate(0,-18); break;
      case '+':
      case '=': rig.dolly(.71); break;
      case '-': rig.dolly(-.71); break;
      case 'Enter':
        if(rig.location==='inside') activateStudio(studioPick());
        else if(rig.canEnter()) enterCabin();
        else walkToCabin();
        break;
      default: return;
    }
    event.preventDefault();
  });
  document.addEventListener('keydown',(event)=>{
    const key=event.key.toLowerCase();
    if(rig.location!=='inside'||workPanels.opened||event.target.closest('select,input,textarea')||!['w','a','s','d'].includes(key))return;
    studioKeys.add(key);
    event.preventDefault();
  });
  document.addEventListener('keyup',(event)=>studioKeys.delete(event.key.toLowerCase()));
  window.addEventListener('blur',()=>studioKeys.clear());

  new ResizeObserver(resize).observe(stage);
  resize();
  applySeason(current);
  applyLighting(current,night);
  let last=performance.now(), skyTime=-2, animationTime=0;
  const skyRotation=new T.Quaternion();
  let oldAngle=0, chairShadow=0, lastCatShadow=-Infinity;
  function frame(now) {
    const dt=Math.min(.22,Math.max(.001,(now-last)/1000));
    last=now;
    const reduce=motionPreference.matches;
    if(!reduce) animationTime+=dt;
    const lightingChanged=changing||lightStart!==null;
    if(changing){
      const progress=reduce?1:clamp((now-start)/1010,0,1);
      current=blend(from,target,smooth(progress,0,1));
      applySeason(current);
      if(progress===1){
        changing=false;
        delete stage.dataset.transitioning;
        tour.seasonChanged();
      }
    }
    if(lightStart!==null){
      const progress=reduce?1:clamp((now-lightStart)/1010,0,1);
      night=mix(lightFrom,lightTarget,smooth(progress,0,1));
      if(progress===1){
        lightStart=null;
        stage.removeAttribute('data-light-transition');
      }
    }
    if(lightingChanged){
      applyLighting(current,night);
      skyDirty=true;
    }
    if(studioKeys.size&&rig.location==='inside'&&!workPanels.opened){
      const forward=Number(studioKeys.has('w'))-Number(studioKeys.has('s'));
      const side=Number(studioKeys.has('d'))-Number(studioKeys.has('a'));
      if(forward||side)rig.stepInside(forward,side,Math.min(dt,.05)*.92/Math.hypot(forward,side));
    }
    rig.update(now,dt);
    if(skyDirty||(night>0&&!skyRotation.equals(camera.quaternion))||(!reduce&&animationTime-skyTime>.075)){
      paintSky(width,height,atmosphere,animationTime,camera,night);
      skyRotation.copy(camera.quaternion);
      skyTime=animationTime;
      skyDirty=false;
    }
    if(!rig.moving){
      if(rig.location==='door')tour.arrived('door');
      else if(rig.location==='inside'){
        tour.arrived('desk');
        if(rig.seated)tour.deskSettled();
      }
      else if(rig.preset==='meadow')tour.arrived('trail');
      else if(rig.preset==='aerial')tour.arrived('season');
    }
    studio.update(now/1000,dt,reduce);
    if(chairShadow!==studio.chairPull&&(studio.chairPull===0||studio.chairPull===1)){
      chairShadow=studio.chairPull;
      sun.shadow.needsUpdate=true;
    }
    cabin.updatePorchLights(night,animationTime,reduce);
    const angle=rig.open*1.67;
    if(Math.abs(angle-oldAngle)>.003){
      cabin.doorPivot.rotation.y=angle;
      oldAngle=angle;
      sun.shadow.needsUpdate=true;
    }
    cabin.entryLight.intensity=rig.light;
    breeze.value=animationTime;
    updateWeather(animationTime,current,pixelRatio);
    const {x,z}=camera.position;
    const walking=rig.location==='walking';
    const catMoving=updateCat(dt,{x,z,near:rig.nearGround(),relocating:rig.relocating,walking,
      traveling:walking||rig.groundTravel,
      inside:rig.location==='inside'||rig.location==='entering'||rig.location==='exiting',
      atDoor:rig.location==='door'||rig.canEnter()},reduce);
    if(catMoving && now-lastCatShadow>(compact?230:145)) {
      sun.shadow.needsUpdate=true;
      lastCatShadow=now;
    }
    landmarks.update(current,atmosphere,night,animationTime);
    landmarks.reflect(renderer,scene,camera,now);
    renderer.render(scene,camera);
    sceneControls(animationTime);
    if(!loading.hidden) {
      loading.hidden=true;
      stage.setAttribute('aria-busy','false');
      tour.showIntro();
    }
  }
  renderer.setAnimationLoop(frame);
})();
