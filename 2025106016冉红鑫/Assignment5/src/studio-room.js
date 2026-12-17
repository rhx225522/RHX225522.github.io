(() => {
  'use strict';
  const T=window.THREE,W=window.Alpine;
  const {mesh,box,surface,color,smooth,mix}=W;
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const palette={
    cream:['#e5c6a1','#c49769','#af8057','#d7af7c','#e8dec4','#668789','#f4e8ce','#ffe0ae'],
    vintage:['#926246','#a1714f','#6d412e','#aa724d','#c7ad82','#697356','#ead2a6','#ffbf75'],
    blue:['#9baeb3','#c4ab8c','#647781','#dbc6a6','#e7e3d5','#648bb6','#f2e9d9','#ffe3b4']
  };
  const layouts=[
    {id:'desk',name:'书桌前',x:-.56,z:.14,target:[-1.0,1.38,-1.24]},
    {id:'shelf',name:'书架前',x:1.08,z:-.13,target:[1.18,1.00,-1.30]},
    {id:'window',name:'窗边',x:.15,z:-.85,target:[.12,1.61,-1.53]},
    {id:'door',name:'门口',x:.80,z:1.08,target:[.64,1.35,1.59]}
  ];
  W.buildStudio=function buildStudio(cabin) {
    const {books,projects,story}=W.studioData, parent=new T.Group();
    parent.name='Studio interior';
    cabin.group.add(parent);
    const wood=(hex)=>surface({color:hex,map:cabin.liningMap});
    const furniture=wood('#d7af7c'), trim=wood('#af8057'), peg=wood('#cea876');
    const plain=(hex)=>surface({color:hex});
    const paper=plain('#f2e4c6'), brass=plain('#a57639'), wire=plain('#463e32'), dark=plain('#344342');
    const cream=plain('#e8ddc6'), ceramic=plain('#b88163'), cork=plain('#a38258'), leaves=plain('#587453');
    const mat=plain('#b68f55'), accent=plain('#668789'), cloth=plain('#e8dec4');
    const rounded=new T.BoxGeometry(1,1,1,8,8,8);
    const verts=rounded.attributes.position;
    const normal=v(0,0,0);
    for(let i=0;i<verts.count;i++){
      const x=verts.getX(i),y=verts.getY(i),z=verts.getZ(i);
      const tx=T.MathUtils.clamp(x,-.445,.445),ty=T.MathUtils.clamp(y,-.445,.445),tz=T.MathUtils.clamp(z,-.445,.445);
      normal.set(x-tx,y-ty,z-tz).normalize().multiplyScalar(.055);
      verts.setXYZ(i,tx+normal.x,ty+normal.y,tz+normal.z);
    }
    rounded.computeVertexNormals();
    const bulb=new T.SphereGeometry(1,16,10), tube=new T.CylinderGeometry(1,1,1,16);
    const loader=new T.TextureLoader(), maps=new Map();
    const texture=(url)=>{
      if(!maps.has(url)){
        const map=loader.load(window.AlpineStudioTextures[url],undefined,undefined,()=>{});
        map.colorSpace=T.SRGBColorSpace;
        map.anisotropy=4;
        maps.set(url,map);
      }
      return maps.get(url);
    };
    function swatch(w,h,draw){
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      draw(canvas.getContext('2d'),w,h);
      const map=new T.CanvasTexture(canvas);
      map.colorSpace=T.SRGBColorSpace;
      map.anisotropy=4;
      return map;
    }
    function solid(material,x,y,z,a,b,c,group=parent){
      const object=mesh(rounded,material,group,x,y,z);
      object.scale.set(a,b,c);
      return object;
    }
    function oval(material,x,y,z,a,b,c,group=parent){
      const object=mesh(bulb,material,group,x,y,z);
      object.scale.set(a,b,c);
      return object;
    }
    function cylinder(material,x,y,z,r,h,group=parent){
      const object=mesh(tube,material,group,x,y,z);
      object.scale.set(r,h,r);
      return object;
    }
    function line(material,points,radius,group=parent){
      const curve=new T.CatmullRomCurve3(points.map((p)=>v(...p)));
      return mesh(new T.TubeGeometry(curve,Math.max(8,points.length*4),radius,5,false),material,group);
    }
    function sheet(map,x,y,z,w,h,rx=0,ry=0,group=parent,lit=false){
      const material=lit?new T.MeshBasicMaterial({map,side:T.DoubleSide}):surface({map,side:T.DoubleSide});
      const object=mesh(new T.PlaneGeometry(w,h),material,group,x,y,z);
      object.rotation.set(rx,ry,0);
      object.castShadow=false;
      return object;
    }
    const labelMap=(text,bg='#f1dfbb',fg='#514d43')=>swatch(384,92,(ctx,w,h)=>{
      ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.fillStyle=fg;ctx.font='bold 25px sans-serif';
      ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillText(text,w/2,h/2,w-20);
    });
    const targets=[], targetMeshes=[], solids=[];
    function target(id,name,group,center,size,range=2.05){
      const hit=box(group,new T.MeshBasicMaterial({visible:false}),...center,...size);
      hit.castShadow=false;hit.receiveShadow=false;
      const outline=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(...size)),new T.LineBasicMaterial({color:'#fff0bf',transparent:true,opacity:.58}));
      outline.position.copy(hit.position);
      outline.visible=false;
      group.add(outline);
      const value={id,name,hit,outline,range};
      hit.userData.studioTarget=value;
      targets.push(value);targetMeshes.push(hit);
      return value;
    }
    const collision=(x0,z0,x1,z1)=>solids.push({x0,z0,x1,z1});

    // Table and chair occupy the west half of the room and leave the center aisle clear.
    solid(furniture,-1.03,1.145,-1.15,1.22,.073,.55);
    solid(trim,-1.03,1.076,-1.35,1.15,.095,.075);
    for(const x of [-1.54,-.52])for(const z of [-1.354,-.941]) {
      solid(furniture,x,.751,z,.064,.71,.065);
    }
    collision(-1.64,-1.43,-.42,-.875);
    const chair=new T.Group();
    const chairAtRest=-.61, chairTravel=.35;
    chair.position.set(-1.00,0,chairAtRest);
    chair.rotation.y=-.17;
    parent.add(chair);
    solid(furniture,0,.818,0,.39,.072,.37,chair);
    oval(cloth,0,.87,-.012,.178,.038,.156,chair);
    for(const x of [-.145,.145])for(const z of [-.13,.13]){
      const leg=solid(trim,x,.61,z,.047,.43,.045,chair);leg.rotation.z=x*.37;
    }
    for(const x of [-.15,.15])solid(furniture,x,1.043,.143,.044,.39,.044,chair);
    solid(furniture,0,1.19,.143,.366,.092,.053,chair);
    const drape=solid(accent,.044,1.066,.166,.18,.306,.024,chair);
    drape.rotation.z=-.055;
    for(let i=0;i<8;i++)solid(cloth,-.034+i*.021,.938,.181,.0025,.032,.003,chair);
    const chairBounds={x0:-1.23,z0:-.82,x1:-.77,z1:-.39};
    solids.push(chairBounds);
    let chairPull=0;
    function setChairPull(value){
      if(value===chairPull)return;
      chairPull=value;
      const offset=value*chairTravel;
      chair.position.z=chairAtRest+offset;
      chairBounds.z0=-.82+offset;
      chairBounds.z1=-.39+offset;
    }
    const seat=v(chair.position.x,cabin.floor+1.1,chairAtRest+chairTravel-.015).add(cabin.group.position);
    solid(cloth,-1.02,.418,-.33,1.28,.015,1.07);
    for(const x of [-1.58,-.47])solid(accent,x,.427,-.33,.019,.004,1.01);
    for(let i=0;i<25;i++)for(const z of [-.879,.219]){
      solid(cloth,-1.624+i*.049,.410,z,.012,.004,.040);
    }

    const drawer=new T.Group();drawer.position.set(-.64,1.055,-1.06);parent.add(drawer);
    solid(furniture,0,-.025,0,.341,.045,.306,drawer);
    solid(furniture,0,.005,.149,.359,.088,.025,drawer);
    for(const x of [-.164,.164])solid(trim,x,.017,0,.019,.060,.29,drawer);
    solid(brass,0,.013,.171,.109,.014,.018,drawer);
    for(let i=0;i<3;i++){
      solid(paper,-.020+i*.013,.005+i*.010,.048,.143,.009,.105,drawer);
      sheet(texture(projects[i].cover),-.020+i*.013,.011+i*.010,.048,.133,.096,-Math.PI/2,0,drawer);
    }
    target('drawer','备用作品卡',drawer,[0,.012,.163],[.36,.105,.08],1.49);

    const computer=new T.Group();computer.position.set(-1.264,1.185,-1.272);parent.add(computer);
    solid(cream,0,.016,.020,.286,.033,.235,computer);
    solid(cream,0,.194,-.022,.391,.318,.240,computer);
    solid(cream,0,.193,.098,.420,.325,.055,computer);
    solid(dark,0,.205,.132,.322,.223,.022,computer);
    const screenMap=swatch(640,416,(ctx,w,h)=>{
      const bg=ctx.createLinearGradient(0,0,w,h);
      bg.addColorStop(0,'#578577');bg.addColorStop(1,'#213c36');
      ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#80aa93';ctx.beginPath();ctx.moveTo(0,280);ctx.lineTo(140,102);ctx.lineTo(289,288);
      ctx.lineTo(465,150);ctx.lineTo(640,290);ctx.lineTo(640,416);ctx.lineTo(0,416);ctx.fill();
      ctx.fillStyle='#eae0b8';ctx.font='bold 28px sans-serif';ctx.fillText('BELOW THE SNOWLINE',34,58);
      for(const [i,label] of ['个人简历','贪吃蛇','项目预览'].entries()){
        const x=44+i*192;
        ctx.fillStyle='#f4ead0';ctx.fillRect(x,150,56,46);
        ctx.fillStyle='#315647';ctx.fillRect(x+9,158,38,27);
        ctx.fillStyle='#fff5dc';ctx.font='25px sans-serif';ctx.fillText(label,x,239);
      }
    });
    const screen=sheet(screenMap,0,.205,.144,.301,.197,0,0,computer,true);
    screen.material.color.set('#9cbaad');
    solid(plain('#609775'),.133,.072,.135,.014,.007,.006,computer);
    const sticky=sheet(labelMap('想法 → 作品','#e8bf77'),.151,.118,.153,.08,.047,0,0,computer);
    sticky.rotation.z=-.20;
    target('computer','老式电脑',computer,[0,.19,.021],[.43,.335,.28],2.25);
    solid(cream,-1.268,1.199,-1.015,.372,.030,.118);
    const keys=W.instances(parent,new T.BoxGeometry(.018,.010,.018),paper,48,false);
    for(let i=0;i<48;i++)W.put(keys,i,-1.428+(i%12)*.029,1.218,-1.055+Math.floor(i/12)*.024,1,1,1);
    solid(cork,-1.005,1.184,-1.017,.123,.006,.120);
    oval(cream,-1.005,1.204,-1.02,.039,.023,.058);
    line(wire,[[-1.01,1.201,-1.076],[-1.032,1.195,-1.12],[-1.005,1.195,-1.187],[-1.106,1.204,-1.27]],.0028);
    line(wire,[[-1.59,1.15,-.96],[-1.63,1.085,-.96],[-1.66,1.062,-.96],[-1.68,1.033,-.95]],.009);
    oval(dark,-1.64,1.010,-.964,.033,.054,.042);
    oval(dark,-1.71,.999,-.954,.034,.052,.042);
    solid(cloth,-1.505,.826,-1.025,.15,.225,.069);
    line(cork,[[-1.525,.932,-1.024],[-1.541,1.051,-1.03],[-1.479,1.050,-1.03],[-1.465,.925,-1.02]],.005);
    solid(dark,-1.49,1.045,-1.24,.043,.020,.017);

    const deskBulb=new T.MeshStandardMaterial({color:'#f3eddf',emissive:'#ffd799',emissiveIntensity:0,roughness:.67});
    cylinder(brass,-.792,1.202,-1.309,.081,.028);
    line(brass,[[-.79,1.21,-1.312],[-.82,1.34,-1.32],[-.818,1.511,-1.314],[-.747,1.566,-1.276],[-.690,1.521,-1.215]],.012);
    const shade=mesh(new T.CylinderGeometry(.048,.087,.061,24),deskBulb,parent,-.686,1.500,-1.212);
    shade.rotation.z=-.16;
    solid(dark,-.805,1.223,-1.27,.025,.011,.013);
    const deskLight=new T.PointLight('#ffd799',0,1.53,2);
    deskLight.position.set(-.683,1.449,-1.181);
    parent.add(deskLight);
    target('lamp','白玻璃罩台灯',parent,[-.753,1.39,-1.27],[.26,.43,.15],1.95);

    const bookAngle=-.06;
    for(const [i,x] of [[0,-.799],[1,-.684]]){
      const leaf=solid(paper,x,1.192,-1.033,.114,.017,.130);
      leaf.rotation.z=(i===0?1:-1)*.07;
      const page=sheet(texture(story[i]?.src||projects[3].cover),x,1.202,-1.033,.104,.116,-Math.PI/2);
      page.rotation.z=bookAngle;
    }
    target('story','分镜本 · 阿影',parent,[-.741,1.204,-1.032],[.24,.037,.15],1.70);
    const pencil=cylinder(brass,-.587,1.194,-.987,.005,.106);
    pencil.rotation.x=Math.PI/2;pencil.rotation.z=-.42;
    cylinder(cork,-.513,1.183,-1.309,.042,.006);
    cylinder(cream,-.513,1.216,-1.309,.036,.063);
    cylinder(plain('#645042'),-.513,1.248,-1.309,.031,.004);
    const handle=mesh(new T.TorusGeometry(.021,.005,5,15),cream,parent,-.475,1.217,-1.308);
    handle.rotation.y=.09;

    const camera=new T.Group();camera.position.set(-.601,1.184,-1.189);camera.rotation.y=.19;parent.add(camera);
    solid(dark,0,.051,0,.145,.095,.069,camera);
    solid(dark,-.044,.106,-.005,.061,.026,.055,camera);
    solid(brass,.039,.103,-.007,.036,.011,.025,camera);
    for(const [mat,r,z,depth] of [[dark,.053,.043,.043],[brass,.047,.066,.012],[plain('#436563'),.040,.073,.010]]){
      cylinder(mat,.012,.056,z,r,depth,camera).rotation.x=Math.PI/2;
    }
    oval(plain('#a8c2b7'),.001,.070,.080,.017,.013,.005,camera);
    line(cork,[[-.070,.061,.013],[-.112,.013,.002],[-.080,.011,.049],[-.044,.012,.023]],.008,camera);
    cylinder(dark,-.087,.006,.049,.034,.011,camera);
    solid(dark,.076,.008,.058,.024,.007,.018,camera);
    target('camera','摄像机 · 相册',camera,[0,.056,.021],[.168,.123,.12],1.81);

    const phone=new T.Group();phone.position.set(-.455,1.187,-1.047);phone.rotation.x=-.13;parent.add(phone);
    const phoneDisplay=swatch(208,384,(ctx,w,h)=>{
      ctx.fillStyle='#e9e0c7';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#376559';ctx.fillRect(0,0,w,102);
      ctx.fillStyle='#fff2d4';ctx.font='bold 31px sans-serif';ctx.fillText('发布记录',39,72);
      for(let i=0;i<3;i++){
        ctx.fillStyle=['#cc986e','#9baa7d','#9c746e'][i];ctx.fillRect(20,130+i*80,64,57);
        ctx.fillStyle='#537165';ctx.fillRect(98,142+i*80,80,10);ctx.fillRect(98,164+i*80,57,6);
      }
    });
    solid(trim,0,.016,0,.082,.035,.082,phone);
    solid(dark,0,.077,.012,.079,.147,.019,phone);
    const phoneScreen=sheet(phoneDisplay,0,.078,.023,.068,.128,0,0,phone,true);
    phoneScreen.material.color.set('#8b9d91');
    target('phone','手机 · 发布记录',phone,[0,.078,.015],[.088,.146,.028],1.75);

    const board=swatch(624,370,(ctx,w,h)=>{
      ctx.fillStyle='#bd9464';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#78583e';
      for(let x=13;x<w;x+=19)for(let y=14;y<h;y+=19){
        ctx.beginPath();ctx.arc(x,y,2.15,0,Math.PI*2);ctx.fill();
      }
    });
    solid(peg,-1.047,1.832,-1.462,1.144,.676,.042);
    sheet(board,-1.047,1.832,-1.436,1.105,.635);
    solid(trim,-1.047,1.502,-1.421,1.143,.028,.084);
    for(const [i,x] of [[0,-1.410],[1,-1.047],[2,-.683]]) {
      const start=projects[i], card=new T.Group();
      card.position.set(x,1.921,-1.413);
      card.rotation.z=[.071,-.022,-.053][i];
      parent.add(card);
      solid(paper,0,0,0,.280,.322,.011,card);
      sheet(texture(start.cover),0,.020,.007,.249,.241,0,0,card);
      sheet(labelMap(i===0?'黑眼圈求职记':i===1?'8,563 份问卷':'长乐塬'),0,-.122,.008,.245,.043,0,0,card);
      solid(brass,0,.167,.014,.032,.031,.017,card);
      target('project-'+start.id,start.title,card,[0,.012,.012],[.278,.325,.024],2.10);
    }
    sheet(labelMap('大广赛国赛二等奖','#d5b483'),-1.406,1.655,-1.410,.272,.066);
    sheet(labelMap('新文科校金奖','#d5b483'),-.686,1.655,-1.409,.261,.062);
    sheet(texture(projects[8].cover),-1.117,1.638,-1.408,.115,.102);
    const sketch=swatch(238,146,(ctx,w,h)=>{
      ctx.fillStyle='#eee0c2';ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='#a58c6d';ctx.lineWidth=3;
      for(let i=0;i<3;i++){
        const x=16+i*76;ctx.strokeRect(x,30,57,64);ctx.beginPath();ctx.moveTo(x+3,78);
        ctx.lineTo(x+24,47+i*4);ctx.lineTo(x+33,64);ctx.lineTo(x+53,54);ctx.stroke();
      }
    });
    sheet(sketch,-.976,1.625,-1.407,.128,.081);

    const shelfX=1.183;
    solid(trim,shelfX,.862,-1.441,.71,.875,.027);
    for(const x of [.833,1.533])solid(furniture,x,.862,-1.306,.043,.878,.30);
    for(const y of [.453,.719,1.002,1.300])solid(furniture,shelfX,y,-1.301,.746,.046,.319);
    collision(.80,-1.47,1.57,-1.13);
    const colors=['#918d65','#9a604c','#678491','#9b8863','#687b65','#bd9e6e','#496576','#995d5e','#7c625f'];
    books.forEach((entry,i)=>{
      const front=i===0||i===7, upper=i<5;
      const x=(upper?[.916,1.022,1.134,1.255,1.388]:[.89,1.005,1.190,1.371])[upper?i:i-5];
      const h=.151+(i*7%5)*.016, y=(upper?1.027:.745)+h*.5, z=-1.275;
      const book=new T.Group();book.position.set(x,y,z);parent.add(book);
      const m=plain(colors[i]), width=front?.112:.054+(i%2)*.013, depth=front?.056:.126;
      solid(m,0,0,0,width,h,depth,book);
      solid(paper,0,0,.003,width*.78,h*.94,depth*.85,book);
      for(const sign of [-1,1])solid(m,sign*width*.48,0,0,.006,h,depth,book);
      if(front)sheet(texture(entry.cover),0,0,depth*.504,width*.98,h*.99,0,0,book);
      else {
        const spine=sheet(labelMap(entry.title,colors[i],'#fff0d2'),0,0,depth*.503,h*.98,width*.95,0,0,book);
        spine.rotation.z=Math.PI/2;
        sheet(texture(entry.cover),width*.505,0,0,depth,h,0,Math.PI/2,book);
      }
      target('book-'+entry.id,entry.title,book,[0,0,0],[width+.006,h,depth+.006],1.68);
    });
    solid(accent,1.209,1.339,-1.255,.35,.058,.223);
    solid(paper,1.211,1.339,-1.142,.33,.035,.009);
    sheet(texture(projects[5].cover),1.21,1.370,-1.254,.331,.208,-Math.PI/2);
    target('project-06','冬之旅',parent,[1.209,1.345,-1.255],[.36,.09,.229],1.95);
    const basket=solid(cork,.975,.571,-1.30,.232,.167,.240);
    basket.rotation.y=.025;
    for(let i=0;i<8;i++)solid(i%2?mat:cork,.975,.491+i*.021,-1.176,.22,.008,.008);
    line(trim,[[.927,.59,-1.173],[.940,.620,-1.169],[.992,.620,-1.169],[1.006,.59,-1.173]],.009);
    for(const x of [1.21,1.407]){
      solid(cork,x,.561,-1.288,.168,.156,.236);
      solid(paper,x,.640,-1.285,.174,.025,.235);
      solid(paper,x,.567,-1.168,.067,.026,.005);
    }

    function plant(x,y,z){
      mesh(new T.CylinderGeometry(.053,.034,.072,12),ceramic,parent,x,y+.034,z);
      cylinder(cork,x,y+.072,z,.046,.005);
      for(let i=0;i<7;i++){
        const a=i*2.399, dx=Math.cos(a)*(.035+i*.010),dz=Math.sin(a)*(.037+i*.009);
        line(leaves,[[x,y+.073,z],[x+dx*.52,y+.13+i*.009,z+dz*.54],[x+dx,y+.16+i*.010,z+dz]],.003);
        const leaf=oval(leaves,x+dx,y+.152+i*.010,z+dz,.017,.012,.039);
        leaf.rotation.y=-a;leaf.rotation.x=-.36;
      }
    }
    plant(.430,1.108,-1.423);
    oval(plain('#6b755f'),-.20,1.117,-1.402,.031,.013,.023);
    function curtain(x,y,z) {
      solid(wire,x,y+.422,z,.83,.017,.020);
      for(const side of [-1,1]){
        const coords=[];
        const cuts=10, rows=14, clothWidth=.157;
        const pt=(i,j)=>{
          const u=i/cuts,t=j/rows, pinch=1-.50*Math.pow(Math.sin(t*Math.PI),2);
          return [x+side*(.376-u*clothWidth*pinch),y+.398-t*.763,z+.017*Math.cos(u*Math.PI*7)+.020*Math.sin(t*7)];
        };
        for(let i=0;i<cuts;i++)for(let j=0;j<rows;j++){
          const a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1);coords.push(...a,...b,...c,...a,...c,...d);
        }
        const liner=cloth.clone();liner.side=T.DoubleSide;
        curtainMaterials.push(liner);
        mesh(W.geometry(coords),liner,parent);
        solid(brass,x+side*.335,y+.019,z+.021,.103,.016,.042);
      }
    }
    const curtainMaterials=[];
    curtain(.12,1.51,-1.433);

    const chimes=new T.Group();chimes.position.set(-1.575,1.936,-.245);parent.add(chimes);
    cylinder(brass,0,0,0,.064,.013,chimes);
    for(let i=0;i<5;i++){
      const a=i*6.283/5,x=Math.cos(a)*.039,z=Math.sin(a)*.039;
      line(wire,[[x,0,z],[x,-.13-i*.016,z]],.0015,chimes);
      cylinder(brass,x,-.168-i*.016,z,.007,.076+i*.009,chimes);
    }
    target('chime','铜风铃',chimes,[0,-.13,0],[.15,.275,.15],1.16);

    const hooks=new T.Group();hooks.position.set(1.620,1.467,.85);hooks.rotation.y=-Math.PI/2;parent.add(hooks);
    solid(trim,0,.079,0,.38,.058,.029,hooks);
    for(const x of [-.13,0,.13])line(brass,[[x,.087,.016],[x,.041,.043],[x,.060,.058]],.008,hooks);
    solid(cloth,-.103,-.174,.057,.180,.252,.068,hooks);
    line(cork,[[-.169,-.077,.066],[-.143,.030,.043],[-.080,.030,.043],[-.045,-.069,.067]],.009,hooks);
    const scarf=solid(accent,.129,-.133,.062,.088,.335,.029,hooks);
    scarf.rotation.z=-.09;
    solid(furniture,0,-.375,.092,.406,.031,.169,hooks);
    solid(cork,0,-.348,.088,.162,.021,.108,hooks);
    const key=mesh(new T.TorusGeometry(.023,.004,5,13),brass,hooks,-.011,-.332,.088);
    key.rotation.x=Math.PI/2;
    solid(brass,.025,-.333,.091,.053,.008,.008,hooks);
    solid(mat,.639,.415,1.354,.652,.016,.298);
    for(const x of [.436,.574]){
      oval(trim,x,.456,1.302,.059,.040,.104);
      oval(cloth,x,.488,1.344,.052,.037,.052);
    }
    oval(accent,1.463,.451,1.216,.178,.068,.166);
    oval(cloth,1.463,.501,1.212,.127,.022,.112);
    mesh(new T.CylinderGeometry(.047,.033,.037,16),cream,parent,1.467,.431,.958);
    cylinder(plain('#7da0a3'),1.467,.451,.958,.042,.004);

    const stringBulb=new T.MeshStandardMaterial({color:'#fff1cf',emissive:'#ffd996',emissiveIntensity:2});
    const stringAt=x=>2.295-.134*Math.sin((x+1.62)/.660*Math.PI)**2;
    const stringPoints=Array.from({length:21},(_,i)=>{
      const x=-1.62+i*.066;return [x,stringAt(x),-1.437];
    });
    line(wire,stringPoints,.0042);
    for(let i=0;i<11;i++){
      const x=-1.565+i*.118,y=stringAt(x);
      cylinder(brass,x,y-.013,-1.434,.009,.026);
      oval(stringBulb,x,y-.032,-1.433,.018,.026,.018);
    }
    const stringLight=new T.PointLight('#ffd799',.48,2.55,2);
    stringLight.position.set(-.96,2.107,-1.269);parent.add(stringLight);
    const ceilingGlass=new T.MeshStandardMaterial({color:'#e4dbc6',emissive:'#ffd799',emissiveIntensity:0});
    cylinder(brass,.28,2.451,.11,.169,.032);
    oval(ceilingGlass,.28,2.405,.11,.152,.067,.153);
    const ceilingLight=new T.PointLight('#ffd799',0,4.15,1.78);
    ceilingLight.position.set(.28,2.324,.11);parent.add(ceilingLight);
    solid(cream,1.607,1.260,1.205,.031,.181,.225);
    for(const [id,name,z] of [['string','灯串开关',1.140],['ceiling','顶灯开关',1.262]]){
      solid(brass,1.581,1.26,z,.019,.065,.049);
      target(id,name,parent,[1.564,1.26,z],[.039,.101,.088],1.32);
    }
    for(const x of [-1.12,-.42,.42,1.10])solid(cabin.rafters,x,2.505,0,.079,.094,2.96);
    for(const z of [-.70,.61])solid(cabin.rafters,0,2.515,z,3.28,.111,.108);
    const ceilingBoard=wood('#e5c6a1');
    for(let i=0;i<12;i++)solid(ceilingBoard,0,2.604,-1.366+i*.247,3.32,.040,.244);

    const poses=layouts.map((point)=>({ ...point, world:v(point.x,cabin.floor+.033,point.z).add(cabin.group.position),
      look:v(...point.target).add(cabin.group.position)}));
    let selected, style='cream', stamp=0, chimeSince=-100,lastTime=0;
    const lights={lamp:false,string:true,ceiling:false}, channels=[0,1,0];
    let drawerOpen=false;
    try{if(Object.hasOwn(palette,localStorage.getItem('alpine-studio-style')))style=localStorage.getItem('alpine-studio-style');}catch{}
    const materials=[cabin.lining,cabin.floorboards,cabin.rafters,furniture,cloth,accent,cream];
    const apply=(colors)=>materials.forEach((material,i)=>material.color.copy(colors[i]));
    const colorsFor=(id)=>palette[id].map(color);
    let end=colorsFor(style), start=end;
    apply(end);
    function setStyle(id,now){
      if(!Object.hasOwn(palette,id)||id===style)return;
      start=[...materials.map(material=>material.color.clone()),stringLight.color.clone()];
      end=colorsFor(id);
      style=id;
      stamp=now;
      try{localStorage.setItem('alpine-studio-style',style);}catch{}
    }
    const outlinePos=v(0,0,0);
    parent.updateWorldMatrix(true,true);
    const occluders=[];
    cabin.group.traverse((object)=>{
      if(object.isMesh&&object.material.visible!==false&&object.visible){
        const materials=Array.isArray(object.material)?object.material:[object.material];
        if(materials.some(m=>m.visible!==false&&!m.transparent))occluders.push(object);
      }
    });
    function pick(ray){
      const hit=ray.intersectObjects(targetMeshes,false)[0];
      if(!hit)return null;
      const item=hit.object.userData.studioTarget;
      if(hit.distance>item.range)return null;
      const blocking=ray.intersectObjects(occluders,false).find(value=>value.distance>.025);
      if(blocking && blocking.distance<hit.distance-.025)return null;
      return item;
    }
    function highlight(item){
      if(selected===item)return;
      if(selected)selected.outline.visible=false;
      selected=item;
      if(selected)selected.outline.visible=true;
    }
    function activate(id){
      if(Object.hasOwn(lights,id)){lights[id]=!lights[id];return true;}
      if(id==='drawer'){drawerOpen=!drawerOpen;return true;}
      if(id==='chime'){chimeSince=lastTime;return true;}
      if(id==='computer')screen.material.color.set('#fff9dd');
      if(id==='phone')phoneScreen.material.color.set('#fff9dd');
      return false;
    }
    const lightColor=new T.Color();
    function update(now,dt,reduced){
      lastTime=now;
      const t=reduced||!stamp?1:smooth((now-stamp)/.62,0,1);
      materials.forEach((material,i)=>material.color.lerpColors(start[i],end[i],t));
      lightColor.lerpColors(start[7],end[7],t);
      peg.color.copy(furniture.color).multiplyScalar(.81);
      cabin.interiorTrim.color.copy(cabin.rafters.color);
      ceilingBoard.color.copy(cabin.lining.color).multiplyScalar(.85);
      for(const m of curtainMaterials)m.color.copy(cloth.color);
      [deskLight,stringLight,ceilingLight].forEach(light=>light.color.copy(lightColor));
      const damping=reduced?1:1-Math.exp(-dt*9);
      for(const [i,key] of ['lamp','string','ceiling'].entries())channels[i]=mix(channels[i],Number(lights[key]),damping);
      deskLight.intensity=channels[0]*1.12;
      deskBulb.emissiveIntensity=channels[0]*2.25;
      stringLight.intensity=channels[1]*.54;
      stringBulb.emissiveIntensity=channels[1]*2.85;
      ceilingLight.intensity=channels[2]*2.6;
      ceilingGlass.emissiveIntensity=channels[2]*1.4;
      drawer.position.z=mix(drawer.position.z,drawerOpen?-.888:-1.06,damping);
      const elapsed=now-chimeSince;
      chimes.rotation.x=!reduced&&elapsed<3?Math.sin(elapsed*15)*Math.exp(-elapsed*1.6)*.29:0;
      chimes.rotation.z=chimes.rotation.x*.31;
    }
    function targetPosition(item){return item.hit.getWorldPosition(outlinePos);}
    return {parent,poses,solids,targets,pick,highlight,activate,update,targetPosition,setStyle,setChairPull,seat,
      get style(){return style;},get chairPull(){return chairPull;},lit:(id)=>lights[id],drawerIsOpen:()=>drawerOpen};
  };
})();
