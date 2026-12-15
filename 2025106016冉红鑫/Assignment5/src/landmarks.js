(() => {
  'use strict';
  const T=window.THREE, W=window.Alpine;
  const {height,pond,pondDistance,random,color,put,instances,mesh,box,surface,mix}=W;
  const stoneGeometry=new T.IcosahedronGeometry(1,1);
  const twigGeometry=new T.CylinderGeometry(.64,1,1,6);
  const bark=surface({color:'#655342',flatShading:true});
  const dryWood=surface({color:'#8a775e',flatShading:true});
  const rock=surface({flatShading:true});
  const coolStone=color('#67756c'), warmStone=color('#b3a487');
  const pickStone=(r)=>coolStone.clone().lerp(warmStone,r());

  function limb(parent,material,a,b,radius) {
    const delta=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
    const piece=mesh(twigGeometry,material,parent,...a.map((value,i)=>(value+b[i])*.5));
    piece.scale.set(radius,delta.length(),radius);
    piece.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
    return piece;
  }

  function water(scene,compact) {
    const r=random(2390), {x,z,level,rx,rz}=pond;
    const stones=instances(scene,stoneGeometry,rock,compact?155:242);
    for(let i=0;i<stones.count;i++){
      const angle=r()*6.2832, d=.36+Math.pow(r(),.51)*.93;
      const px=x+Math.cos(angle)*rx*d,pz=z+Math.sin(angle)*rz*d;
      const atShore=pondDistance(px,pz)>.86;
      const size=.032+Math.pow(r(),2.6)*(atShore?.23:.12);
      put(stones,i,px,height(px,pz)+size*.24,pz,size*(1.05+r()*.87),size*.57,size,r()*6.28);
      stones.setColorAt(i,pickStone(r));
    }
    const reedGeometry=new T.BufferGeometry();
    const blades=[];
    for(let n=0;n<7;n++){
      const a=n*2.399, sx=Math.cos(a)*.060, sz=Math.sin(a)*.060;
      const h=.21+r()*.20;
      blades.push(sx-.018,0,sz,sx+.018,0,sz,sx*1.8,h,sz*1.8);
    }
    reedGeometry.setAttribute('position',new T.Float32BufferAttribute(blades,3));
    reedGeometry.computeVertexNormals();
    const reeds=instances(scene,reedGeometry,surface({side:T.DoubleSide}),132);
    for(let i=0;i<reeds.count;i++){
      const a=r()*6.2832;
      const rim=1+.084*Math.sin(a*3+.5)+.043*Math.sin(a*5-1.2);
      const d=rim*(1.019+r()*.16);
      const px=x+Math.cos(a)*rx*d,pz=z+Math.sin(a)*rz*d;
      const s=.45+r()*.52;
      put(reeds,i,px,height(px,pz)-.015,pz,s,s,s,a);
      reeds.setColorAt(i,color('#716441').lerp(color('#a1ad66'),r()));
    }

    const target=new T.WebGLRenderTarget(compact?420:720,compact?275:445,{type:T.HalfFloatType,generateMipmaps:false});
    const mirror=new T.PerspectiveCamera(), plane=new T.Plane(), clip=new T.Vector4(), q=new T.Vector4();
    const texMatrix=new T.Matrix4();
    const forward=new T.Vector3(), look=new T.Vector3(), reflectedUp=new T.Vector3();
    const previousColor=new T.Color(), eye=new T.Vector3();
    const sphere=new T.Sphere(new T.Vector3(x,level,z),4.1), frustum=new T.Frustum(), viewProjection=new T.Matrix4();
    const uniforms={
      mirrorMap:{value:target.texture}, mirrorMatrix:{value:texMatrix},
      time:{value:0}, freeze:{value:0}, frostTint:{value:color('#dceaf1')},
      skyTint:{value:color('#a7c9d6')}, waterTint:{value:color('#558e88')},
      moonDirection:{value:W.moonDirection}, night:{value:0}
    };
    const dayWater=color('#558e88'), nightWater=color('#234864');
    const dayFrost=color('#dceaf1'), nightFrost=color('#627f9f');
    const material=new T.ShaderMaterial({
      transparent:true,depthWrite:false,uniforms,
      vertexShader:`
        uniform mat4 mirrorMatrix;
        varying vec4 vMirror;
        varying vec3 vWorld;
        void main(){
          vec4 wp=modelMatrix*vec4(position,1.);
          vWorld=wp.xyz;
          vMirror=mirrorMatrix*wp;
          gl_Position=projectionMatrix*viewMatrix*wp;
        }
      `,
      fragmentShader:`
        uniform sampler2D mirrorMap;
        uniform float time,freeze,night;
        uniform vec3 skyTint,waterTint,frostTint,moonDirection;
        varying vec4 vMirror;
        varying vec3 vWorld;
        float hash(vec2 p){return fract(sin(dot(p,vec2(37.7,227.3)))*43758.5453);}
        float noise(vec2 p){
          vec2 ip=floor(p),u=fract(p); u=u*u*(3.-2.*u);
          return mix(mix(hash(ip),hash(ip+vec2(1,0)),u.x),mix(hash(ip+vec2(0,1)),hash(ip+vec2(1,1)),u.x),u.y);
        }
        void main(){
          vec2 p=vWorld.xz;
          vec2 bank=(p-vec2(${x},${z}))/vec2(${rx},${rz});
          float a=atan(bank.y,bank.x);
          float edge=length(bank)/(1.+.084*sin(a*3.+.5)+.043*sin(a*5.-1.2));
          if(edge>1.065) discard;
          float ice=smoothstep(1.04-freeze*.65,1.11-freeze*.65,edge+(noise(p*4.)-.5)*.12)*smoothstep(0.,.22,freeze);
          float w=sin(p.x*9.+p.y*6.+time*1.24+sin(p.y*2.1))+sin(p.y*13.-p.x*5.-time*.88)*.46;
          float streak=pow(max(0.,sin(p.y*25.+p.x*11.+sin(p.x*17.)*.85+time*1.49)),17.);
          vec2 ripple=vec2(w*.0028,sin(p.x*6.-p.y*11.+time*.97)*.0039)*(1.-ice);
          vec2 uv=clamp(vMirror.xy/max(vMirror.w,.00001)*.5+.5+ripple,vec2(.002),vec2(.998));
          vec4 mirror=texture2D(mirrorMap,uv);
          vec3 reflected=mix(skyTint,mirror.rgb/max(.01,mirror.a),mirror.a);
          vec3 n=normalize(vec3(w*.026,1.,cos(p.y*11.-time)*.038));
          vec3 viewDir=normalize(cameraPosition-vWorld);
          float facing=abs(dot(viewDir,n));
          float fresnel=.17+.83*pow(1.-facing,3.15);
          float depth=1.-smoothstep(.55,1.04,edge);
          float clearBed=smoothstep(.14,.46,facing)*(.33+.67*smoothstep(.45,1.,edge));
          vec3 result=mix(waterTint*(.63+.21*depth),reflected,fresnel);
          result+=vec3(.07,.14,.13)*streak*(.30+.7*fresnel)*mix(1.,.22,night);
          float glint=pow(max(0.,dot(reflect(-viewDir,n),moonDirection)),112.);
          result+=vec3(.47,.63,.91)*glint*night*(.06+.15*streak)*fresnel;
          float opacity=clamp(.27+fresnel*.73+depth*.20-clearBed*.30,.24,.98);
          float bubbles=noise(p*47.);
          float crust=noise(p*9.)*.59+noise(p*22.)*.41;
          vec3 frost=mix(frostTint*.62,frostTint*1.08,smoothstep(.21,.82,crust));
          frost+=smoothstep(.92,1.,bubbles)*mix(.18,.06,night);
          float crack=1.-smoothstep(.008,.025,abs(noise(p*3.1)-.53));
          frost-=crack*(.08+.10*crust)*smoothstep(.22,.94,edge)*mix(1.,.42,night);
          gl_FragColor=vec4(mix(result,frost,ice),mix(opacity,.96,ice));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `
    });
    const planeGeometry=new T.PlaneGeometry(rx*2.60,rz*2.60);
    planeGeometry.rotateX(-Math.PI/2);
    const waterMesh=mesh(planeGeometry,material,scene,x,level,z);
    waterMesh.castShadow=false;
    waterMesh.receiveShadow=false;
    waterMesh.renderOrder=1;

    let previousTime=-Infinity;
    const previousCamera=new T.Matrix4(), previousProjection=new T.Matrix4();
    let needsReflection=true;
    const skyTint=new T.Color();
    return {
      update(state,atmosphere,night,time){
        skyTint.copy(atmosphere.skyTop).lerp(atmosphere.skyBottom,.42);
        if(uniforms.freeze.value!==state.winter||uniforms.night.value!==night||!uniforms.skyTint.value.equals(skyTint)) needsReflection=true;
        uniforms.time.value=time;
        uniforms.freeze.value=state.winter;
        uniforms.night.value=night;
        uniforms.skyTint.value.copy(skyTint);
        uniforms.waterTint.value.copy(dayWater).lerp(nightWater,night);
        uniforms.frostTint.value.copy(dayFrost).lerp(nightFrost,night);
        reeds.visible=state.winter<.96;
      },
      reflect(renderer,scene,camera,now,force=false) {
        if(camera.position.y<level+.07)return;
        if(!force && now-previousTime<(compact?110:60))return;
        if(!force&&!needsReflection&&previousCamera.equals(camera.matrixWorld)&&previousProjection.equals(camera.projectionMatrix))return;
        viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
        if(!frustum.setFromProjectionMatrix(viewProjection).intersectsSphere(sphere))return;
        previousTime=now;
        previousCamera.copy(camera.matrixWorld);
        previousProjection.copy(camera.projectionMatrix);
        needsReflection=false;
        camera.getWorldDirection(forward);
        eye.copy(camera.position);
        mirror.position.set(eye.x,2*level-eye.y,eye.z);
        look.copy(mirror.position).add(forward.setY(-forward.y));
        reflectedUp.set(0,1,0).applyQuaternion(camera.quaternion);
        mirror.up.set(reflectedUp.x,-reflectedUp.y,reflectedUp.z);
        mirror.lookAt(look);
        mirror.updateMatrixWorld();
        mirror.projectionMatrix.copy(camera.projectionMatrix);
        texMatrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
        // Clip the mirrored view at the waterline so the bed cannot cover the reflected mountains.
        plane.setFromNormalAndCoplanarPoint(new T.Vector3(0,1,0),new T.Vector3(x,level-.017,z));
        plane.applyMatrix4(mirror.matrixWorldInverse);
        clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
        const projection=mirror.projectionMatrix.elements;
        q.set((Math.sign(clip.x)+projection[8])/projection[0],(Math.sign(clip.y)+projection[9])/projection[5],
          -1,(1+projection[10])/projection[14]);
        clip.multiplyScalar(2/clip.dot(q));
        projection[2]=clip.x;
        projection[6]=clip.y;
        projection[10]=clip.z+1;
        projection[14]=clip.w;
        const previousTarget=renderer.getRenderTarget();
        const previousAlpha=renderer.getClearAlpha();
        const auto=renderer.shadowMap.autoUpdate, needed=renderer.shadowMap.needsUpdate;
        renderer.getClearColor(previousColor);
        waterMesh.visible=false;
        renderer.shadowMap.autoUpdate=false;
        renderer.shadowMap.needsUpdate=false;
        try {
          renderer.setRenderTarget(target);
          renderer.setClearColor(0,0);
          renderer.clear();
          renderer.render(scene,mirror);
        } finally {
          renderer.setRenderTarget(previousTarget);
          renderer.setClearColor(previousColor,previousAlpha);
          renderer.shadowMap.autoUpdate=auto;
          renderer.shadowMap.needsUpdate=needed;
          waterMesh.visible=true;
        }
      }
    };
  }

  function larchGrove(scene,compact) {
    const r=random(381), needles=[], twig=[];
    const treeLayout=[
      [6.48,-2.15,4.72],[9.84,-.64,5.09],[6.41,2.49,3.99],[9.41,1.87,4.59],
      [10.68,-3.34,4.11],[8.35,-4.79,3.86],[7.15,-4.1,3.53],[10.15,3.63,3.58],
      [11.53,-.16,3.48],[11.10,-4.01,4.30],[9.93,-5.03,3.15]
    ];
    for(const [x,z,h] of treeLayout) {
      const y=height(x,z), lean=(r()-.5)*.51;
      limb(scene,bark,[x,y-.12,z],[x+lean,y+h,z+.1],h*.044);
      for(let n=0;n<5;n++){
        const a=n*1.256+r()*.45, reach=.30+r()*.37;
        const xx=x+Math.cos(a)*reach, zz=z+Math.sin(a)*reach;
        limb(scene,bark,[x,y+.16,z],[xx,height(xx,zz)+.018,zz],h*.020);
      }
      for(let tier=0;tier<7;tier++){
        const t=.38+tier*.093;
        const turn=tier*1.23+r()*.40;
        const branchCount=5+(tier%2);
        for(let n=0;n<branchCount;n++){
          const angle=turn+n/branchCount*6.283, lx=Math.cos(angle), lz=Math.sin(angle);
          const reach=h*(1-t)*(.29+r()*.16);
          const start=[x+lean*t,y+h*t,z+t*.1];
          const end=[start[0]+lx*reach,start[1]-.07+r()*.33,start[2]+lz*reach];
          twig.push([start,end,h*(1-t)*.009]);
          for(let k=0;k<(compact?3:5);k++){
            const q=.36+k/(compact?3:5)*.66;
            const rr=.195+reach*.22*r();
            needles.push([mix(start[0],end[0],q)+(r()-.5)*.24,mix(start[1],end[1],q)+(r()-.5)*.19,
              mix(start[2],end[2],q)+(r()-.5)*.24,rr*(1+r()*.6),rr*(.32+r()*.24),rr,
              angle, -.18+r()*.33,.68+r()*.35]);
          }
        }
      }
    }
    const twigSet=instances(scene,twigGeometry,bark,twig.length,true);
    const dummy=new T.Object3D(), up=new T.Vector3(0,1,0), dir=new T.Vector3();
    twig.forEach(([a,b,radius],i)=>{
      dummy.position.fromArray(a).lerp(new T.Vector3().fromArray(b),.5);
      dir.fromArray(b).sub(new T.Vector3().fromArray(a));
      dummy.scale.set(radius,dir.length(),radius);
      dummy.quaternion.setFromUnitVectors(up,dir.normalize());
      dummy.updateMatrix();
      twigSet.setMatrixAt(i,dummy.matrix);
    });
    const foliageMaterial=surface({flatShading:true});
    const foliage=instances(scene,new T.IcosahedronGeometry(1,0),foliageMaterial,needles.length,true);
    needles.forEach(([x,y,z,sx,sy,sz,yaw,tilt,shade],i)=>{
      put(foliage,i,x,y,z,sx,sy,sz,yaw,tilt);
      foliage.setColorAt(i,new T.Color(shade,shade,shade));
    });
    const shrubGeo=new T.IcosahedronGeometry(1,1);
    const brush=instances(scene,shrubGeo,surface({flatShading:true}),24);
    const moss=instances(scene,stoneGeometry,rock,18);
    const details=[[6.62,.34],[7.05,2.12],[8.12,-2.41],[9.37,.59],[9.43,2.33],[10.27,-.96]];
    details.forEach(([x,z],i)=>{
      for(let k=0;k<4;k++){
        const xx=x+(r()-.5)*.53, zz=z+(r()-.5)*.48,s=.10+r()*.16;
        put(brush,i*4+k,xx,height(xx,zz)+s*.59,zz,s,s*.84,s,r()*6);
        brush.setColorAt(i*4+k,color('#687745').lerp(color('#a4a463'),r()));
      }
      for(let k=0;k<3;k++){
        const xx=x+(r()-.5)*.80,zz=z+(r()-.5)*.75,s=.08+r()*.15;
        put(moss,i*3+k,xx,height(xx,zz)+.035,zz,s*1.4,s*.48,s,r()*6);
        moss.setColorAt(i*3+k,color('#657362').lerp(color('#879456'),r()));
      }
    });
    const needlesGround=instances(scene,new T.BoxGeometry(1,1,1),surface(),compact?200:330);
    const grovePath=W.spurs.grove.curve;
    for(let i=0;i<needlesGround.count;i++){
      const p=grovePath.getPointAt(.43+r()*.56);
      const x=p.x+(r()-.5)*1.64, z=p.y+(r()-.5)*1.4;
      put(needlesGround,i,x,height(x,z)+.017,z,.008+r()*.018,.008,.035+r()*.12,r()*6.28);
      needlesGround.setColorAt(i,color('#a76222').lerp(color('#dfac48'),r()));
    }
    const spring=color('#a8bc58'), summer=color('#628049'), gold=color('#e2a32d'), brown=color('#8a612f');
    return (state)=>{
      foliage.visible=state.winter<.89;
      needlesGround.visible=state.autumn>.20;
      brush.material.color.setRGB(1-.22*state.winter,1-.10*state.autumn,1-.22*state.autumn);
      foliageMaterial.color.copy(summer).lerp(spring,state.thaw*.67).lerp(gold,state.autumn).lerp(brown,state.winter);
    };
  }

  function hillsidePasture(scene,snow) {
    const r=random(821);
    const wallPath=new T.SplineCurve([[-6.93,5.05],[-7.83,5.13],[-8.97,5.20],[-10.12,5.38],[-10.48,4.09]]
      .map(([x,z])=>new T.Vector2(x,z)));
    const courses=32;
    const stones=instances(scene,stoneGeometry,rock,courses*3,true);
    const caps=instances(scene,stoneGeometry,snow,courses);
    for(let layer=0;layer<3;layer++)for(let n=0;n<courses;n++){
      const {x,y:z}=wallPath.getPointAt((n+.4+layer*.19)/courses);
      const y=height(x,z)+.068+layer*.127;
      put(stones,layer*courses+n,x,y,z,.13+r()*.09,.071+r()*.047,.12+r()*.055,r()*6,(r()-.5)*.5);
      stones.setColorAt(layer*courses+n,pickStone(r));
      if(layer===2)put(caps,n,x-.018,y+.081,z+.022,.12+r()*.064,.037+r()*.026,.115,r()*6);
    }
    const line=[[-10.49,4.03],[-10.49,2.92],[-10.13,1.77],[-9.42,.66],[-8.5,-.20]];
    let previous;
    line.forEach(([x,z],i)=>{
      const y=height(x,z);
      const post=[x+(r()-.5)*.25,y+.68+r()*.20,z+(r()-.5)*.17];
      limb(scene,dryWood,[x,y-.10,z],post,.079);
      const low=[mix(x,post[0],.39),y+.24,mix(z,post[2],.39)];
      const high=[mix(x,post[0],.77),y+.55,mix(z,post[2],.77)];
      if(previous) {
        limb(scene,dryWood,previous[0],low,.037);
        if(i!==3)limb(scene,bark,previous[1],high,.044);
      }
      previous=[low,high];
      const drift=mesh(stoneGeometry,snow,scene,x+.18,y+.009,z+.29);
      drift.scale.set(.44,.063,.27);
      drift.castShadow=false;
    });
    const tx=-8.89,tz=5.68,ty=height(tx,tz);
    const trough=new T.Group();
    trough.position.set(tx,ty+.05,tz);
    trough.rotation.y=-.30;
    scene.add(trough);
    const gray=surface({color:'#899183',flatShading:true});
    const rim=surface({color:'#a0a08a',flatShading:true});
    box(trough,gray,0,.11,0,1.22,.22,.56);
    for(const sign of [-1,1]){
      box(trough,rim,0,.25,sign*.251,1.26,.17,.103);
      box(trough,rim,sign*.578,.253,0,.107,.17,.47);
    }
    const basin=box(trough,surface({color:'#638988'}),0,.185,0,1.06,.039,.41);
    basin.castShadow=false;
    const glaze=box(trough,snow,0,.211,0,1.055,.015,.405);
    glaze.castShadow=false;
    for(let i=0;i<8;i++){
      const brick=mesh(stoneGeometry,gray,trough,-.47+i*.136,.08,.286);
      brick.scale.set(.08,.09,.047);
    }

    const lx=-8.46,lz=3.85,ly=height(lx,lz), logShape=new T.CylinderGeometry(1,1,1,8);
    const endGrain=surface({color:'#c59e68'});
    const pile=instances(scene,logShape,[bark,endGrain,endGrain],18,true);
    for(let i=0;i<18;i++){
      const row=Math.floor(i/6), col=i%6;
      const s=.077+r()*.022;
      put(pile,i,lx+(col-2.5)*.143+(row%2)*.051,ly+.073+row*.139,lz+(r()-.5)*.12,s,.49+r()*.18,s,.06,Math.PI/2);
      const matrix=new T.Matrix4();
      pile.getMatrixAt(i,matrix);
      const object=new T.Object3D();
      matrix.decompose(object.position,object.quaternion,object.scale);
      object.rotation.set(Math.PI/2+(r()-.5)*.12,.04,(r()-.5)*.16);
      object.updateMatrix();
      pile.setMatrixAt(i,object.matrix);
    }
    for(let i=0;i<5;i++) {
      const patch=mesh(stoneGeometry,snow,scene,lx+(i-2)*.15,ly+.425,lz+.04);
      patch.scale.set(.14,.04,.23);
      patch.castShadow=false;
    }
    return [wallPath.getSpacedPoints(20).map((point)=>point.toArray()),line,
      [[tx-.57,tz-.19],[tx+.57,tz+.19]],[[lx-.42,lz],[lx+.42,lz]]];
  }

  W.landmarks=function landmarks(scene,snow,compact) {
    const pondView=water(scene,compact);
    const grove=larchGrove(scene,compact);
    const barriers=hillsidePasture(scene,snow);
    return { barriers, reflect:pondView.reflect, update:pondView.update, season:grove };
  };
})();
