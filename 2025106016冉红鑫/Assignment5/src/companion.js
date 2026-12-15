(() => {
  'use strict';
  const T=window.THREE, W=window.Alpine;
  const {height,smooth,mix,clamp,mesh,surface}=W;
  const XZ=(x,z)=>new T.Vector2(x,z);
  const home=XZ(3.70,4.29);
  const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

  function tabby() {
    const material=surface({color:'#ffffff'});
    material.onBeforeCompile=(shader)=>{
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 coat;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\ncoat=position;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 coat;')
        .replace('#include <color_fragment>',`#include <color_fragment>
          vec3 p=coat;
          float grain=sin(p.x*63.+p.z*39.)*sin(p.y*46.+p.x*47.);
          float bands=sin(p.z*17.+p.y*4.2+abs(p.x)*3.5+sin(p.y*5.)*.83);
          float stripe=smoothstep(.34,.75,bands)*smoothstep(-.7,-.16,p.y);
          vec3 ash=mix(vec3(.35,.338,.30),vec3(.090,.105,.102),stripe*.86);
          vec3 bib=vec3(.79,.775,.71);
          diffuseColor.rgb *= mix(bib,ash,smoothstep(-.63,-.24,p.y+sin(p.z*8.)*.12))*(.96+grain*.055);
        `);
    };
    return material;
  }

  function makeCat(scene) {
    const fur=tabby(), cream=surface({color:'#e7e0d0'}), dark=surface({color:'#514c48'});
    const earPink=surface({color:'#a77d76',side:T.DoubleSide}), nose=surface({color:'#8d564e'});
    const eye=surface({color:'#a9b46d'}), pupil=surface({color:'#252925'});
    const sheen=new T.MeshBasicMaterial({color:'#f4f4df'});
    const sphere=new T.SphereGeometry(1,16,12);
    const root=new T.Group();
    root.name='Alpine tabby';
    scene.add(root);
    const joint=(parent,x,y,z)=>{
      const group=new T.Group();
      group.position.set(x,y,z);
      parent.add(group);
      return group;
    };
    const oval=(parent,material,x,y,z,sx,sy,sz)=>{
      const part=mesh(sphere,material,parent,x,y,z);
      part.scale.set(sx,sy,sz);
      return part;
    };
    const body=joint(root,0,.24,0);
    oval(body,fur,0,.007,-.022,.105,.125,.225);
    oval(body,fur,0,.004,-.164,.115,.111,.103);
    oval(body,fur,0,.030,.122,.098,.118,.113);
    oval(body,cream,0,-.030,.174,.081,.101,.072);

    const head=joint(body,0,.085,.191);
    oval(head,fur,0,.031,.042,.093,.086,.085);
    const ears=[];
    for(const side of [-1,1]) {
      const ear=joint(head,side*.053,.092,.025);
      ears.push(ear);
      const outline=[-.042,-.012,-.023,.042,-.009,-.026,side*.025,.089,-.024,
        -.038,-.007,.032,side*.025,.089,-.024,.032,-.008,.026,
        -.042,-.012,-.023,side*.025,.089,-.024,-.038,-.007,.032,
        .032,-.008,.026,side*.025,.089,-.024,.042,-.009,-.026];
      mesh(W.geometry(outline),dark,ear);
      const lin=mesh(W.geometry([-.025,-.002,.031,side*.021,.062,-.010,.026,-.008,.031]),earPink,ear);
      lin.castShadow=false;
      const iris=oval(head,eye,side*.039,.038,.107,.022,.015,.011);
      iris.rotation.y=side*.37;
      oval(head,pupil,side*.039,.039,.116,.006,.012,.0045);
      oval(head,sheen,side*.040+.004,.046,.120,.0035,.0035,.002);
      oval(head,cream,side*.024,-.006,.105,.031,.030,.031);
    }
    oval(head,nose,0,.005,.134,.014,.008,.008);
    oval(head,cream,0,-.025,.105,.029,.014,.026);
    const whiskerLines=[];
    for(const side of [-1,1])for(let n=0;n<3;n++){
      whiskerLines.push(.022*side,-.004-n*.008,.126,.112*side,.010-n*.023,.142-n*.009);
    }
    const whiskers=new T.BufferGeometry();
    whiskers.setAttribute('position',new T.Float32BufferAttribute(whiskerLines,3));
    head.add(new T.LineSegments(whiskers,new T.LineBasicMaterial({color:'#e6ddc9',transparent:true,opacity:.78})));

    const tail=[];
    let segment=joint(body,0,.046,-.208);
    for(let i=0;i<6;i++){
      const s=.027-i*.003;
      oval(segment,i%2===0?fur:dark,0,0,-.038,s,s,.062);
      tail.push(segment);
      segment=joint(segment,0,0,-.069);
    }
    const legs=[];
    for(const fore of [true,false])for(const side of [-1,1]){
      const hip=joint(root,side*(fore?.065:.075),.24,fore?.11:-.125);
      oval(hip,fur,0,-.055,fore?0:-.015,fore?.031:.047,.083,.043);
      const knee=joint(hip,0,-.103,fore?-.005:-.021);
      oval(knee,fur,0,-.040,0,.022,.054,.027);
      oval(knee,cream,0,-.096,.018,.030,.029,.050);
      legs.push({hip,knee,fore,side});
    }
    return {root,body,head,ears,tail,legs};
  }

  function trailNetwork() {
    const nodes=[];
    function node(point) {
      const same=nodes.findIndex(({p})=>point.distanceToSquared(p)<.0004);
      if(same>=0)return same;
      nodes.push({p:point,links:[]});
      return nodes.length-1;
    }
    function join(a,b) {
      if(a===b)return;
      const weight=nodes[a].p.distanceTo(nodes[b].p);
      nodes[a].links.push([b,weight]);
      nodes[b].links.push([a,weight]);
    }
    function curve(spline,ts) {
      let previous=-1;
      for(const t of ts){
        const next=node(spline.getPointAt(t));
        if(previous>=0)join(previous,next);
        previous=next;
      }
    }
    const steps=(count)=>Array.from({length:count+1},(_,i)=>i/count);
    const {pond,grove,pasture}=W.spurs;
    curve(W.trail,[...steps(24).filter(t=>t<=.83),pond.junction,.34,grove.junction,.83].sort((a,b)=>a-b));
    const branchStart=W.branch.getPointAt(0);
    let trailT=.34, best=Infinity;
    for(const t of steps(100)){
      const d=branchStart.distanceToSquared(W.trail.getPointAt(t));
      if(d<best){best=d;trailT=t;}
    }
    const trunk=node(W.trail.getPointAt(.34));
    const attach=node(W.trail.getPointAt(trailT));
    if(trunk!==attach)join(trunk,attach);
    join(attach,node(branchStart));
    curve(W.branch,[...steps(25),pasture.junction].sort((a,b)=>a-b));
    for(const {curve:spur} of Object.values(W.spurs)) curve(spur,steps(18));
    const base=node(home);
    join(node(W.trail.getPointAt(.83)),base);
    const nearest=(point)=>{
      let index=base,d=Infinity;
      nodes.forEach(({p},i)=>{
        const gap=p.distanceToSquared(point);
        if(gap<d){d=gap;index=i;}
      });
      return index;
    };

    function route(start,goal) {
      const count=nodes.length;
      const dist=new Float32Array(count).fill(Infinity);
      const previous=new Int16Array(count).fill(-1);
      const used=new Uint8Array(count);
      dist[start]=0;
      for(let turn=0;turn<count;turn++){
        let id=-1, best=Infinity;
        for(let i=0;i<count;i++){
          if(!used[i]&&dist[i]<best){id=i;best=dist[i];}
        }
        if(id<0||id===goal)break;
        used[id]=1;
        for(const [next,gap] of nodes[id].links){
          const candidate=dist[id]+gap;
          if(candidate<dist[next]){
            dist[next]=candidate;
            previous[next]=id;
          }
        }
      }
      const path=[];
      for(let i=goal;i>=0;i=previous[i]){
        path.unshift(nodes[i].p);
        if(i===start)return path;
      }
      return [];
    }
    return {base,nodes,nearest,route};
  }

  W.companion=function companion(scene) {
    const cat=makeCat(scene), paths=trailNetwork();
    const at=home.clone(), prior=new T.Vector2(), travel=new T.Vector2(), heading=new T.Vector2(0,-1);
    const target=new T.Vector2(), pathDirection=new T.Vector2();
    let initialized=false, tracking=false, recentlyMoved=0, paused=0, path=[], goalNode=-1;
    let pace=0, stride=0, turn=1.58, stand=0, headTurn=0, poseTime=0, motion=0;
    function takeRoute(goal) {
      if(goal===goalNode)return;
      goalNode=goal;
      path=paths.route(paths.nearest(at),goal);
      if(path[0]?.distanceTo(at)<.09)path.shift();
    }

    return (dt,visitor,reduced)=>{
      const {x,z,near,relocating,inside,atDoor,walking,traveling}=visitor;
      if(!initialized){prior.set(x,z);initialized=true;}
      travel.set(x-prior.x,z-prior.y);
      prior.set(x,z);
      poseTime+=reduced?0:dt;
      const step=travel.length();
      const moves=traveling&&near&&!relocating&&!inside&&!atDoor && step>=Math.max(.006,dt*.115) && (walking||step<2.2);
      if(moves){
        recentlyMoved=.61;
        travel.multiplyScalar(1/step);
        heading.lerp(travel,1-Math.exp(-dt*7)).normalize();
        if(!tracking&&at.distanceTo(prior)<6.45) tracking=true;
      } else recentlyMoved=Math.max(0,recentlyMoved-dt);

      if(relocating||!near||inside||atDoor) {
        tracking=false;
        recentlyMoved=0;
        takeRoute(paths.base);
      } else if(tracking && recentlyMoved>.001) {
        target.copy(prior).addScaledVector(heading,-1.58);
        const lateral=.44;
        target.x+=heading.y*lateral;
        target.y-=heading.x*lateral;
        takeRoute(paths.nearest(target));
      }
      if(tracking&&recentlyMoved===0){
        if(paused===0)path=[];
        paused+=dt;
        goalNode=-1;
      } else paused=0;

      const next=path[0], gap=next?at.distanceTo(next):0;
      const speed=next?clamp(gap*6,.22,tracking?1.88:1.37):0;
      pace=mix(pace,speed,1-Math.exp(-dt*(speed>pace?8:12)));
      if(next){
        pathDirection.copy(next).sub(at).normalize();
        at.addScaledVector(pathDirection,Math.min(gap,pace*dt));
        const a=Math.atan2(pathDirection.x,pathDirection.y);
        turn+=angle(turn,a)*(1-Math.exp(-dt*9));
        if(at.distanceToSquared(next)<.0021)path.shift();
      } else if(!tracking) {
        turn+=angle(turn,1.90)*(1-Math.exp(-dt*2));
      }

      if(tracking && !next){
        const toward=Math.atan2(x-at.x,z-at.y);
        headTurn=mix(headTurn,clamp(angle(turn,toward),-.76,.76),1-Math.exp(-dt*4));
      } else headTurn*=Math.exp(-dt*6);

      motion=mix(motion,clamp(pace/.70,0,1),1-Math.exp(-dt*9));
      const standing=Boolean(next)||(tracking&&recentlyMoved>.03);
      stand=mix(stand,standing?1:0,1-Math.exp(-dt*5));
      stride+=pace*dt*14.5;
      const gait=reduced?0:motion;
      const hx=Math.sin(turn), hz=Math.cos(turn);
      const front=height(at.x+hx*.145,at.y+hz*.145), back=height(at.x-hx*.145,at.y-hz*.145);
      cat.root.position.set(at.x,(front+back)*.5+.014,at.y);
      cat.root.rotation.set(-Math.atan2(front-back,.29)*.74,turn,0,'YXZ');
      cat.body.position.y=mix(.190,.240,stand)+Math.sin(stride*2)*gait*.012;
      cat.body.rotation.x=mix(-.10,0,stand);
      cat.head.rotation.y=headTurn+Math.sin(poseTime*.89)*.065*(1-gait);
      cat.head.rotation.x=Math.sin(poseTime*1.4)*.038+gait*.042;
      cat.ears.forEach((ear,i)=>{
        ear.rotation.z=(i?-.14:.14)+Math.sin(poseTime*2.2+i*1.8)*.11*Math.pow(Math.max(0,Math.sin(poseTime*.71+i)),5);
      });
      for(const {hip,knee,fore,side} of cat.legs){
        const phase=stride+(leftPhase(fore,side)?Math.PI:0);
        hip.position.y=fore?.232:mix(.151,.238,stand);
        hip.rotation.x=Math.cos(phase)*gait*.42+(!fore?.53*(1-stand):0);
        knee.rotation.x=.045+Math.max(0,Math.sin(phase))*gait*.63+(!fore?-.81*(1-stand):0);
      }
      cat.tail.forEach((tail,i)=>{
        tail.rotation.x=mix(i===0?-.46:.09,i===0?.61:.15,stand)+Math.sin(poseTime*2.0-i*.47)*.074;
        tail.rotation.y=mix(i===0?.26:.32,.075,stand)+Math.sin(poseTime*2.3-i*.46)*mix(.16,.10,stand);
      });
      return pace>.035||Math.abs(stand-(standing?1:0))>.025;
    };
  };
  function leftPhase(fore,side) {return fore===(side<0);}
})();
