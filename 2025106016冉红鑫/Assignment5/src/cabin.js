(() => {
  'use strict';

  const T = window.THREE;
  const W = window.Alpine;
  const { box, mesh, surface, height, color, random, mix } = W;
  const timber = surface({ color:'#614a38' });
  const edgeWood = surface({ color:'#493b30' });
  const iron = surface({ color:'#393e3a' });
  const stone = surface({ color:'#908e83', flatShading:true });
  const chairWood = surface({ color:'#9b704b' });
  const splitWood = surface({ color:'#bc9565' });
  const logBark = surface({ color:'#63503b' });
  const snow = surface({ color:'#edf4f2', flatShading:true, transparent:true, opacity:0, depthWrite:false });
  const warmWindow = new T.MeshBasicMaterial({ color:'#e9bb80', transparent:true, opacity:.14, depthWrite:false, side:T.FrontSide });

  function paintedTexture(seed, width, h, paint) {
    const sheet = document.createElement('canvas');
    sheet.width = width;
    sheet.height = h;
    paint(sheet.getContext('2d'),random(seed),width,h);
    const texture = new T.CanvasTexture(sheet);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }

  function woodTexture() {
    return paintedTexture(764,512,128,(ctx,r,w,h) => {
      const wash=ctx.createLinearGradient(0,0,0,h);
      wash.addColorStop(0,'#6d5342');
      wash.addColorStop(.075,'#aa8a68');
      wash.addColorStop(.25,'#806851');
      wash.addColorStop(.81,'#8d735a');
      wash.addColorStop(1,'#574338');
      ctx.fillStyle=wash;
      ctx.fillRect(0,0,w,h);
      for (let i=0;i<410;i++) {
        const x=r()*w, y=r()*h, length=13+r()*w*.42;
        ctx.strokeStyle=r()<.60 ? `rgba(39,29,22,${.08+r()*.29})` : `rgba(217,185,144,${.09+r()*.27})`;
        ctx.lineWidth=.3+r()*1.7;
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.bezierCurveTo(x+length*.24,y-2+r()*4,x+length*.76,y-3+r()*6,x+length,y-1+r()*2);
        ctx.stroke();
      }
      for (const [x,y,rx,ry] of [[107,37,19,6],[356,87,11,5],[213,72,8,3]]) {
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(-.09);
        for (let i=0;i<6;i++) {
          ctx.beginPath();
          ctx.ellipse(0,0,rx+i*2.3,ry+i*1.15,0,0,Math.PI*2);
          ctx.strokeStyle=`rgba(62,44,32,${.69-i*.10})`;
          ctx.lineWidth=1.7;
          ctx.stroke();
        }
        ctx.fillStyle='#554337';
        ctx.beginPath();
        ctx.ellipse(0,0,rx*.55,ry*.55,0,0,Math.PI*2);
        ctx.fill();
        ctx.restore();
      }
    });
  }

  function slateTexture() {
    return paintedTexture(731,128,128,(ctx,r,w,h) => {
      ctx.fillStyle='#928f8a';
      ctx.fillRect(0,0,w,h);
      for(let i=0;i<420;i++) {
        const x=r()*w, y=r()*h;
        ctx.fillStyle=r()<.53?`rgba(34,41,38,${.04+r()*.19})`:`rgba(219,203,175,${.05+r()*.18})`;
        ctx.fillRect(x,y,3+r()*14,.5+r()*1.4);
      }
    });
  }

  function stoneTexture() {
    return paintedTexture(684,128,128,(ctx,r,w,h)=>{
      ctx.fillStyle='#9a998b';
      ctx.fillRect(0,0,w,h);
      for(let i=0;i<1000;i++){
        ctx.fillStyle=r()<.54?'#55565035':'#ded9bf48';
        ctx.fillRect(r()*w,r()*h,.4+r()*5,.4+r()*2);
      }
      for(let i=0;i<23;i++){
        const x=r()*w,y=r()*h;
        ctx.strokeStyle=i%2?'#605f5335':'#e8e3c84b';
        ctx.beginPath();
        ctx.moveTo(x,y);
        ctx.lineTo(x+8+r()*12,y+(r()-.5)*8);
        ctx.stroke();
      }
    });
  }

  function batchBoxes(parent) {
    const groups = new Map();
    return {
      add(material,x,y,z,w,h,d,yaw=0,tilt=0,tint=null) {
        if (!groups.has(material)) groups.set(material,[]);
        groups.get(material).push({ matrix:[x,y,z,w,h,d,yaw,tilt], tint });
      },
      finish() {
        for (const [material, pieces] of groups) {
          const set = W.instances(parent,new T.BoxGeometry(1,1,1),material,pieces.length,true);
          pieces.forEach(({matrix,tint},i) => {
            W.put(set,i,...matrix);
            if (tint) set.setColorAt(i,tint);
          });
        }
      }
    };
  }

  function tube(parent, material, a, b, lower, upper = lower, sides = 7) {
    const origin = new T.Vector3(...a), end = new T.Vector3(...b);
    const direction = end.clone().sub(origin);
    const center = origin.addScaledVector(direction,.5);
    const object = mesh(new T.CylinderGeometry(upper,lower,direction.length(),sides),material,parent,...center.toArray());
    object.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());
    return object;
  }

  function windowFrame(parent,x,y,z,yaw,interiorTrim) {
    const group = new T.Group();
    parent.add(group);
    group.position.set(x,y,z);
    group.rotation.y=yaw;
    const trim = surface({ color:'#a68b68' });
    const pane=mesh(new T.PlaneGeometry(.657,.74),warmWindow,group,0,0,.143);
    pane.castShadow=false;
    pane.receiveShadow=false;
    for (const sign of [-1,1]) {
      box(group,edgeWood,sign*.361,0,.025,.064,.88,.24);
      box(group,edgeWood,0,sign*.402,.025,.77,.063,.24);
      box(group,interiorTrim,sign*.349,0,-.109,.065,.83,.043);
      box(group,interiorTrim,0,sign*.376,-.108,.75,.058,.043);
    }
    box(group,interiorTrim,0,-.441,-.084,.87,.085,.25);
    const folds = surface({ color:'#d9d8c1', side:T.DoubleSide });
    for(const side of [-1,1]) {
      const vertices=[];
      const w=.139;
      for(let i=0;i<12;i++) {
        const a=side*(.298-i*w/12), b=side*(.298-(i+1)*w/12);
        const az=.157 + (i%2)*.027, bz=.157 + ((i+1)%2)*.027;
        const aLow=-.28+.030*Math.sin(i*1.5)+i*.003;
        const bLow=-.28+.030*Math.sin((i+1)*1.5)+(i+1)*.003;
        const aT=side*(.296-i*w/12*.75), bT=side*(.296-(i+1)*w/12*.75);
        vertices.push(a,aLow,az,b,bLow,bz,aT,.34,az,b,bLow,bz,bT,.34,bz,aT,.34,az);
      }
      const curtain = mesh(W.geometry(vertices),folds,group);
      curtain.castShadow=false;
    }
    for (const side of [-1,1]) {
      box(group,trim,side*.38,0,.185,.095,.89,.09);
      box(group,trim,0,side*.43,.184,.79,.085,.092);
    }
    box(group,trim,0,0,.176,.039,.79,.074);
    box(group,trim,0,-.055,.174,.71,.040,.071);
    box(group,edgeWood,0,-.475,.206,.99,.089,.28);
    for (const side of [-1,1]) {
      const shutter=box(group,timber,side*.56,0,.113,.23,.83,.092);
      shutter.rotation.y=side*.19;
      for (let i=-1;i<=1;i++) box(group,edgeWood,side*.56+i*.057,0,.164,.013,.73,.018);
      for (const h of [-.22,.22]) box(group,chairWood,side*.56,h,.177,.223,.042,.032);
    }
  }

  function makeSnowSlabs(group, ridge, span, slope) {
    const positions = [];
    for (const sign of [-1,1]) {
      const edges=[];
      for(let j=0;j<=23;j++) {
        const z=mix(-2.0,2.0,j/23);
        const x=span-.10+.084*Math.sin(j*1.9)+.05*Math.cos(j*.65);
        edges.push([sign*x,ridge-slope*x+.203+Math.sin(j*2.2)*.029,z]);
      }
      const put=(a,b,c)=>positions.push(...a,...b,...c);
      for(let i=0;i<edges.length-1;i++) {
        const a=edges[i], b=edges[i+1];
        const zy=a[2], zz=b[2];
        const c=[0,ridge+.247+.030*Math.sin(i*.55),zy];
        const d=[0,ridge+.247+.030*Math.sin((i+1)*.55),zz];
        const ee=[a[0]*.59,ridge-slope*Math.abs(a[0])*.59+.228+.022*Math.sin(i),zy];
        const ff=[b[0]*.59,ridge-slope*Math.abs(b[0])*.59+.228+.022*Math.sin(i+1),zz];
        if(sign>0) {
          put(c,ee,d); put(ee,ff,d); put(ee,a,ff); put(a,b,ff);
        } else {
          put(c,d,ee); put(ee,d,ff); put(ee,ff,a); put(a,ff,b);
        }
        const lowA=[a[0]*1.003,a[1]-.13,zy], lowB=[b[0]*1.003,b[1]-.13,zz];
        put(a,lowA,b); put(lowA,lowB,b);
      }
    }
    const cover = mesh(W.geometry(positions),snow,group);
    cover.material.side=T.DoubleSide;
    cover.castShadow=false;
  }

  function porchLights(parent,ridge,slope,doorX,hz){
    const wire=surface({color:'#37312b'});
    const brass=surface({color:'#806b4a'});
    const lampGlass=Array.from({length:4},()=>surface({color:'#a69575',emissive:'#ffce83',emissiveIntensity:0}));
    const socket=new T.CylinderGeometry(.023,.025,.038,8);
    const shade=new T.LatheGeometry([
      new T.Vector2(0,-.037),new T.Vector2(.023,-.037),new T.Vector2(.039,-.021),
      new T.Vector2(.039,.009),new T.Vector2(.029,.029),new T.Vector2(.018,.036)
    ],10);
    function hang(run,length,count){
      const line=new T.Curve();
      line.getPoint=(t,out=new T.Vector3())=>{
        run(t,out);
        out.y-=.055*Math.sin(Math.PI*t);
        return out;
      };
      const cable=mesh(new T.TubeGeometry(line,length,.009,5,false),wire,parent);
      cable.castShadow=false;
      for(let i=0;i<count;i++){
        const p=line.getPoint((i+.5)/count);
        mesh(socket,brass,parent,p.x,p.y-.012,p.z).castShadow=false;
        mesh(shade,lampGlass[i%lampGlass.length],parent,p.x,p.y-.060,p.z).castShadow=false;
      }
    }
    hang((t,p)=>{
      const x=mix(-1.81,1.90,t);
      return p.set(x,ridge-slope*Math.abs(x)-.19,1.968);
    },48,16);
    hang((t,p)=>p.set(1.936,ridge-slope*1.936-.19,mix(1.96,-.16,t)),24,9);

    const fixtures=[
      [-.81,2.35,1.92,1.22,2.65],
      [doorX,2.54,hz+.78,3.35,4.30],
      [1.97,2.30,.66,1.46,2.60]
    ].map(([x,y,z,power,range])=>{
      const light=new T.PointLight('#ffd598',0,range,1.72);
      light.position.set(x,y,z);
      parent.add(light);
      return {light,power};
    });
    return (night,time,reduced)=>{
      function variation(i){
        return reduced?1:1+.11*Math.sin(time*.88+i*1.74)+.04*Math.sin(time*1.47+i*.83);
      }
      lampGlass.forEach((glass,i)=>{glass.emissiveIntensity=night*2.35*variation(i);});
      fixtures.forEach(({light,power},i)=>{light.intensity=night*power*variation(i);});
    };
  }

  W.cabin = function cabin(scene) {
    const { x, z } = W.cabinSite;
    const ground=height(x,z);
    const group = new T.Group();
    scene.add(group);
    group.position.set(x,ground+.02,z);
    const width=3.54, depth=3.15, wall=.17, hx=width/2, hz=depth/2;
    const floor=.39, eaves=2.54, ridge=3.53;
    const doorX=.64, doorWidth=.80, doorHeight=1.61;
    const rand=random(7118);
    const woodMap=woodTexture(), roofMap=slateTexture();
    const grain=document.createElement('canvas');
    grain.width=woodMap.image.width;
    grain.height=woodMap.image.height;
    const grainBrush=grain.getContext('2d');
    grainBrush.drawImage(woodMap.image,0,0);
    grainBrush.fillStyle='#f7f4eb';
    grainBrush.globalAlpha=.68;
    grainBrush.fillRect(0,0,grain.width,grain.height);
    const liningMap=new T.CanvasTexture(grain);
    liningMap.colorSpace=T.SRGBColorSpace;
    liningMap.anisotropy=4;
    const lining=surface({map:liningMap,color:'#f5dec0'});
    const interiorTrim=surface({map:liningMap,color:'#b99060'});
    const wood=surface({map:woodMap, color:'#b5a895'});
    const roof=surface({map:roofMap, color:'#c0c2bd'});
    const stones=surface({ flatShading:true });
    const stack=batchBoxes(group);
    const warmStone=color('#c1b5a0'), coldStone=color('#828e89');
    box(group,stone,0,-.133,0,width+.05,.91,depth+.06);
    box(group,edgeWood,0,floor-.037,0,width-.07,.114,depth-.02);
    for (let k=0;k<4;k++) {
      for (let i=0;i<8;i++) {
        const tint=warmStone.clone().lerp(coldStone,rand()*.85);
        const dx= -.5*width+(i+.5)*width/8;
        const y=-.32+k*.18;
        const xx=dx+(k%2 ? .062 : -.025);
        for(const sign of [-1,1]) {
          stack.add(stones,xx,y,sign*(hz+.037+(rand()-.5)*.031),width/8-.016,.145+rand()*.022,.14,0,(rand()-.5)*.08,tint);
          stack.add(stones,sign*(hx+.033),y,xx*depth/width,.14,.149+rand()*.021,depth/8-.018,0,(rand()-.5)*.079,tint);
        }
      }
    }

    const timberColor=color('#f6e4ca'), ashColor=color('#9a9688');
    const chinking=surface({ color:'#4e3c2c' });
    const tint=()=>timberColor.clone().lerp(ashColor,rand()*.7);
    const run=(a,b,y,side) => {
      if (b-a<.045) return;
      if (side==='front' || side==='back') {
        stack.add(wood,(a+b)/2,y,side==='front'?hz:-hz,b-a,.157,wall,0,0,tint());
        stack.add(chinking,(a+b)/2,y,side==='front'?hz:-hz,b-a,.170,.091);
        stack.add(lining,(a+b)/2,y,(side==='front'?1:-1)*(hz-.089),b-a,.158,.014);
      } else {
        stack.add(wood,side==='east'?hx:-hx,y,(a+b)/2,b-a,.157,wall,Math.PI/2,0,tint());
        stack.add(chinking,side==='east'?hx:-hx,y,(a+b)/2,b-a,.170,.091,Math.PI/2);
        stack.add(lining,(side==='east'?1:-1)*(hx-.089),y,(a+b)/2,b-a,.158,.014,Math.PI/2);
      }
    };
    const windows={front:[-.78,1.51],back:[.12,1.51],east:[.19,1.57],west:[-.24,1.57]};
    for (let i=0;i<13;i++) {
      const y=floor+.077+i*.166;
      for (const [side,[wx,wy]] of Object.entries(windows)) {
        const half=side==='front'||side==='back'?hx:hz;
        const end=half+.036;
        const gaps=[];
        if (Math.abs(y-wy)<.40) gaps.push([wx-.329,wx+.329]);
        if (side==='front'&&y<floor+doorHeight+.068) gaps.push([doorX-doorWidth/2,doorX+doorWidth/2]);
        let a=-end;
        for (const [low,high] of gaps) {
          run(a,low,y,side);
          a=high;
        }
        run(a,end,y,side);
      }
    }
    const roofPitch = (ridge-eaves)/hx;
    for (let i=0;i<6;i++) {
      const y=eaves+.068+i*.159, end=(ridge-y)/roofPitch;
      run(-end,end,y,'front');
      run(-end,end,y,'back');
    }
    for (const side of [-1,1]) for (const sign of [-1,1]) {
      box(group,timber,side*(hx-.026),1.45,sign*(hz+.068),.11,2.10,.105);
    }

    const span=2.05;
    const angle=Math.atan(roofPitch);
    for (const sign of [-1,1]) {
      const roofPanel=box(group,edgeWood,sign*span*.5,ridge-roofPitch*span*.5,0,span/Math.cos(angle),.092,3.90);
      roofPanel.rotation.z=-sign*angle;
      for (let row=0;row<10;row++) {
        const cx=span-(row+.49)*span/10;
        const rowY=ridge-roofPitch*cx+.067+row*.0025;
        const count=row%2?12:13;
        for(let col=0;col<count;col++) {
          const tz=-1.955+(col+.5)*3.91/count;
          const tone=color('#fff5e5').lerp(color('#929b9d'),rand()*.57);
          stack.add(roof,sign*(cx+(rand()-.5)*.048),rowY+(rand()-.5)*.025,tz,
            .277+rand()*.024,.063+rand()*.016,3.88/count,0,-sign*angle+(rand()-.5)*.034,tone);
        }
      }
      for (const end of [-1,1]) {
        const beam=box(group,timber,sign*span*.50,ridge-roofPitch*span*.5-.005,end*1.979,span/Math.cos(angle)+.059,.151,.116);
        beam.rotation.z=-sign*angle;
        const lip=box(group,edgeWood,sign*span*.50,ridge-roofPitch*span*.5+.075,end*2.014,span/Math.cos(angle)+.062,.041,.067);
        lip.rotation.z=-sign*angle;
      }
      box(group,timber,sign*1.99,ridge-roofPitch*1.99-.012,0,.125,.134,3.93);
    }
    box(group,roof,0,ridge+.124,0,.164,.112,4.04);
    for (let i=0;i<14;i++) stack.add(roof,0,ridge+.122,-1.92+i*.292,.217,.080,.288,0,rand()*.11,color('#d8ccc0').lerp(color('#a9a69d'),rand()));
    box(group,timber,0,eaves+.095,hz+.138,1.37,.108,.119);
    box(group,edgeWood,0,ridge-.27,hz+.136,.147,.59,.114);
    box(group,timber,0,eaves+.58,hz+.146,.49,.23,.082);
    for (let i=0;i<4;i++) box(group,edgeWood,(i-1.5)*.103,eaves+.58,hz+.194,.039,.109,.021);
    makeSnowSlabs(group,ridge,span,roofPitch);

    const cx=-.52,cz=-.67;
    box(group,stone,cx,3.64,cz,.39,1.45,.45);
    for (let i=0;i<8;i++) {
      const yy=3.04+i*.162;
      for (const side of [-1,1]) {
        for(let n=0;n<2;n++) {
          const shift=((i+n)%2-.5)*.013;
          const shade=warmStone.clone().lerp(coldStone,rand()*.76);
          stack.add(stones,cx+(n-.5)*.193,yy,cz+side*(.226+shift),.18,.147,.056,0,0,shade);
          stack.add(stones,cx+side*(.194+shift),yy,cz+(n-.5)*.224,.052,.147,.205,0,0,shade);
        }
      }
    }
    box(group,stone,cx,4.282,cz,.5,.123,.56);
    box(group,iron,cx,4.366,cz,.23,.10,.26);
    box(group,stone,cx,4.438,cz,.36,.077,.38);
    box(group,snow,cx,4.485,cz,.38,.038,.40).castShadow=false;

    windowFrame(group,-.78,1.51,hz,0,interiorTrim);
    windowFrame(group,hx,1.57,.19,Math.PI/2,interiorTrim);
    windowFrame(group,-hx,1.57,-.24,-Math.PI/2,interiorTrim);
    windowFrame(group,.12,1.51,-hz,Math.PI,interiorTrim);

    const doorFrame=surface({color:'#a4815c'});
    const flagstone=surface({color:'#aca99c',map:stoneTexture(),flatShading:true});
    const stoneShape=new T.BoxGeometry(1,1,1,4,2,4);
    const points=stoneShape.attributes.position;
    for(let n=0;n<points.count;n++){
      const px=points.getX(n),py=points.getY(n),pz=points.getZ(n);
      const wave=Math.sin(px*9+pz*13+py*11);
      points.setXYZ(n,px+wave*.028,py+Math.cos(px*8+pz*6)*.082,pz+wave*.049);
    }
    stoneShape.computeVertexNormals();
    const edgeHeight=height(x+doorX,z+hz+1.08)-group.position.y;
    const treadTops=[];
    for(let i=0;i<3;i++){
      const zz=hz+.16+i*.31;
      const y=mix(floor-.035,edgeHeight+.046,i/2);
      const step=mesh(stoneShape,flagstone,group,doorX,y-.056,zz);
      step.scale.set(1.17+(i%2)*.071,.19,.40);
      step.rotation.y=i%2?.035:-.021;
      const frost=mesh(stoneShape,snow,group,doorX-(i%2)*.17,y+.053,zz+.018);
      frost.scale.set(.86-(i%2)*.22,.044,.32);
      frost.castShadow=false;
      treadTops.push([z+zz,y+.038+group.position.y]);
    }
    box(group,doorFrame,doorX-doorWidth/2-.047,floor+doorHeight*.5,hz+.075,.101,doorHeight+.09,.16);
    box(group,doorFrame,doorX+doorWidth/2+.047,floor+doorHeight*.5,hz+.075,.101,doorHeight+.09,.16);
    box(group,doorFrame,doorX,floor+doorHeight+.058,hz+.075,1.03,.148,.174);
    const doorPivot=new T.Group();
    group.add(doorPivot);
    doorPivot.position.set(doorX-doorWidth/2+.018,floor+.019,hz+.120);
    const doorPlank=surface({map:woodMap,color:'#c2a681'});
    const leafWidth=doorWidth-.032;
    for (let i=0;i<6;i++) {
      const plank=box(doorPivot,doorPlank,(i+.5)*leafWidth/6,doorHeight*.493,0,doorHeight-.073,leafWidth/6-.008,.092);
      plank.rotation.z=Math.PI/2;
    }
    for (const y of [.30,1.23]) {
      box(doorPivot,timber,leafWidth*.50,y,.059,leafWidth-.046,.083,.029);
      box(doorPivot,iron,.055,y,.083,.111,.048,.025);
    }
    const brace=box(doorPivot,timber,leafWidth*.50,.76,.058,.071,1.03,.030);
    brace.rotation.z=-.51;
    mesh(new T.SphereGeometry(.036,10,8),iron,doorPivot,leafWidth-.141,.779,.093);
    const hit=box(doorPivot,new T.MeshBasicMaterial({visible:false}),leafWidth/2,doorHeight*.50,0,leafWidth,doorHeight,.12);
    const frameHit=box(group,new T.MeshBasicMaterial({visible:false}),doorX,floor+doorHeight*.5,hz+.145,.83,1.62,.085);
    for(const target of [hit,frameHit]) {
      target.castShadow=false;
      target.receiveShadow=false;
    }

    const floorboards=surface({map:liningMap,color:'#cfa77b'});
    for (let i=0;i<14;i++) {
      const px=-hx+(i+.5)*width/14;
      const seam=-.70+(i%4)*.43;
      for (const [a,b] of [[-hz,seam],[seam+.012,hz]]) {
        stack.add(floorboards,px,floor+.007,(a+b)/2,b-a,.043,width/14-.015,Math.PI/2,0,tint());
      }
    }
    const rafters=surface({map:liningMap,color:'#967251'});
    for (const sign of [-1,1]) {
      for (let i=0;i<6;i++) {
        const zz=-1.37+i*.55;
        const beam=box(group,rafters,sign*.857,ridge-roofPitch*.857-.12,zz,1.99,.126,.101);
        beam.rotation.z=-sign*angle;
      }
      for(let i=0;i<8;i++){
        const px=sign*(.11+i*.216);
        const board=box(group,floorboards,px,ridge-roofPitch*Math.abs(px)-.059,0,.242,.036,3.13);
        board.rotation.z=-sign*angle;
      }
      box(group,timber,sign*1.59,2.37,0,.147,.142,2.98);
    }
    box(group,timber,0,ridge-.153,0,.19,.18,3.10);
    for (const zz of [-1.08,1.03]) box(group,rafters,0,2.43,zz,3.32,.16,.16);
    const entryLight=new T.PointLight('#ffc481',0,3.8,2);
    entryLight.position.set(doorX,1.87,hz-.05);
    group.add(entryLight);
    const daylight=new T.PointLight('#fff1d4',1.45,4.3,1.65);
    daylight.position.set(.69,1.8,-.38);
    group.add(daylight);

    for(let i=0;i<13;i++) {
      const row=Math.floor(i/4), column=i%4;
      const log=mesh(new T.CylinderGeometry(.095+rand()*.023,.10,.34+rand()*.11,5),[logBark,splitWood,splitWood],
        group,1.40-column*.21+(row%2)*.08,.16+row*.154,hz+.27);
      log.rotation.x=Math.PI/2+(rand()-.5)*.14;
      log.rotation.z=(rand()-.5)*.20;
    }
    for(let i=0;i<3;i++) {
      const log=box(group,splitWood,-1.49+i*.09,.43+i*.101,hz+.18+i*.047,.105,.69+rand()*.21,.102);
      log.rotation.x=-.32;
      log.rotation.z=.30+i*.17;
    }
    stack.finish();
    const updatePorchLights=porchLights(group,ridge,roofPitch,doorX,hz);

    const doorCenter=new T.Vector3(x+doorX,group.position.y+floor+.82,z+hz+.22);
    const threshold=new T.Vector3(x+doorX,group.position.y+floor,z+hz+.12);
    const bounds={left:x-hx-.11,right:x+hx+.11,near:z+hz+.17,back:z-hz-.11};
    return {group,floor,liningMap,lining,interiorTrim,floorboards,rafters,
      doorPivot,doorCenter,threshold,bounds,treadTops,hit,frameHit,entryLight,daylight,warmWindow,snow,updatePorchLights};

  };

  W.fence = function fence(scene,snowMat) {
    const batch=batchBoxes(scene);
    const r=random(776);
    const runs=[
      [[-8.77,3.98],[-7.43,4.04],[-6.04,4.14],[-4.71,4.20],[-3.29,4.38],[-1.91,4.55],[-.64,4.75]],
      [[3.62,5.04],[4.89,4.78],[6.22,4.65],[7.51,4.52],[8.79,4.35]],
      [[8.55,1.75],[8.59,.49],[8.69,-.77]]
    ];
    for(const line of runs) {
      for(let i=0;i<line.length;i++) {
        const [x,z]=line[i], y=height(x,z);
        const lean=(r()-.5)*.12;
        batch.add(chairWood,x,y+.39,z,.125,.87,.128,r()*.6,lean);
        batch.add(timber,x,y+.385,z-.007,.080,.72,.078,.20,lean);
        batch.add(snowMat,x-.040,y+.836,z,.149,.055,.15,.12,lean);
        if(i===0) continue;
        const [ax,az]=line[i-1], ay=height(ax,az);
        for(const h of [.30,.65]) {
          const start=[ax,ay+h,az], end=[x,y+h+(r()-.5)*.037,z];
          tube(scene,chairWood,start,end,.039,.042,5);
          const frost=tube(scene,snowMat,[ax,ay+h+.045,az],[x,y+h+.033+(end[1]-y-h),z],.026,.031,5);
          frost.castShadow=false;
        }
      }
    }
    batch.finish();
    return runs;
  };

  W.drywall=function drywall(scene,snowMat) {
    const r=random(997);
    const courses=new T.IcosahedronGeometry(1,1);
    const count=71;
    const wall=W.instances(scene,courses,surface({flatShading:true,map:stoneTexture()}),count,true);
    const caps=W.instances(scene,courses,snowMat,25);
    const gray=color('#c9c1a9'), blue=color('#838e85');
    const line=[];
    let i=0, k=0;
    for(let row=0;row<3;row++){
      for(let j=0;j<24-row;j++){
        const x=-7.12+j*.295+row*.136, z=4.60+.093*Math.sin(x*1.3)+Math.max(0,-x-5)*.25;
        if(row===0) line.push([x,z]);
        const y=height(x,z)+.07+row*.143;
        const radius=.145+r()*.071;
        const yaw=r()*6.28;
        W.put(wall,i,x,y,z,radius,.082+r()*.032,.145+r()*.054,yaw,(r()-.5)*.4);
        wall.setColorAt(i++,gray.clone().lerp(blue,r()));
        if(row===2) W.put(caps,k++,x+.017,y+.078,z,radius*.81,.054,.13,yaw);
      }
    }
    wall.count=i;
    caps.count=k;
    return line;
  };

  W.deciduous = function deciduous(scene) {
    const r=random(159);
    const bark=surface({color:'#6d5c48'});
    const leaves=surface({flatShading:true});
    const frost=surface({color:'#e3edf0',flatShading:true,transparent:true,depthWrite:false});
    const lobes=[];
    const positions = [[4.87,-2.73,2.08],[-5.62,1.58,1.75],[6.06,-3.42,1.27]];
    for (const [x,z,h] of positions) {
      const y=height(x,z);
      const root=[x,y-.095,z], axis=[x+.10,y+h*.82,z-.05];
      tube(scene,bark,root,axis,h*.034,h*.0135);
      for(let i=0;i<7;i++) {
        const theta=i*2.399+r()*.35;
        const ring=h*(i===0?.035:.17+r()*.18);
        const origin=[x+.04,y+h*(.44+i*.027),z];
        const tip=[x+Math.cos(theta)*ring, y+h*(i===0?1.14:.69+r()*.31),z+Math.sin(theta)*ring];
        tube(scene,bark,origin,tip,h*.016,h*.0035,5);
        const split=[tip[0]+Math.cos(theta+.87)*h*.15,tip[1]+h*.13,tip[2]+Math.sin(theta+.87)*h*.15];
        tube(scene,bark,origin.map((v,j)=>mix(v,tip[j],.61)),split,h*.009,h*.0026,5);
        for(let n=0;n<7;n++) {
          const f=h*(.11+r()*.105);
          lobes.push([tip[0]+(r()-.5)*h*.37,tip[1]+(r()-.5)*h*.31,tip[2]+(r()-.5)*h*.37,f,r(),r()*Math.PI,positions[1][0]===x]);
        }
      }
    }
    const geo=new T.IcosahedronGeometry(1,1);
    const foliage=W.instances(scene,geo,leaves,lobes.length,true);
    const winterFoliage=W.instances(scene,geo,frost,23);
    winterFoliage.castShadow=false;
    for(let i=0;i<winterFoliage.count;i++) {
      const [x,y,z,s,,yaw]=lobes[Math.floor(i/winterFoliage.count*lobes.length)];
      W.put(winterFoliage,i,x,y,z,s*.64,s*.24,s*.53,yaw);
    }
    return { foliage, winterFoliage, lobes };
  };
})();

