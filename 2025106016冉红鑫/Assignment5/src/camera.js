(() => {
  'use strict';

  const T = window.THREE;
  const W = window.Alpine;
  const { clamp, mix, smooth } = W;
  const rad = T.MathUtils.degToRad;
  const angleBetween = (a,b) => Math.atan2(Math.sin(b-a),Math.cos(b-a));
  const pose = (x,y,z,tx,ty,tz) => ({
    x,y,z,yaw:Math.atan2(tx-x,z-tz),pitch:Math.atan2(ty-y,Math.hypot(tx-x,tz-z))
  });
  const fromGround = (x,z,eye,tx,ty,tz) => pose(x,W.height(x,z)+eye,z,tx,ty,tz);
  const blend = (a,b,t) => ({
    x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t),
    yaw:a.yaw+angleBetween(a.yaw,b.yaw)*t,pitch:mix(a.pitch,b.pitch,t)
  });

  W.cameraRig = function cameraRig(camera,cabin,reduceMotion,barriers=[],studio) {
    const { threshold,bounds,treadTops }=cabin;
    const padZ=threshold.z+1.08;
    const padEye=1.47;
    const insideEye=1.44;
    const direction=new T.Vector3();
    camera.up.set(0,1,0);

    function terrainAt(x,z) {
      let terrain=W.height(x,z);
      if(Math.abs(x-threshold.x)<.60) {
        for(const [edge,top] of treadTops) {
          const weight=1-smooth(Math.abs(z-edge),.13,.27);
          terrain=Math.max(terrain,mix(terrain,top,weight));
        }
      }
      return terrain;
    }

    function groundEye(x,z) {
      return Math.max(terrainAt(x,z), (terrainAt(x-.16,z)+terrainAt(x+.16,z)+
        terrainAt(x,z-.16)+terrainAt(x,z+.16))*.25);
    }

    const pad=pose(threshold.x,terrainAt(threshold.x,padZ)+padEye,padZ,
      threshold.x,threshold.y+1.20,threshold.z);
    pad.pitch=clamp(pad.pitch,rad(-12),rad(4));
    const origin=cabin.group.position;
    const room=pose(origin.x+.51,threshold.y+insideEye,origin.z+1.06,origin.x-.04,origin.y+1.44,origin.z-1.37);
    const entryYaw=room.yaw;
    const indoorWalls=studio.solids;
    const doorLane={x0:.10,z0:.72,x1:.28,z1:1.52};
    const aerial=pose(9.4,10.0,22.0,-4.10,4.55,-10.0);

    // Ground presets choose an initial framing and keep their own pitch limits.
    const profiles={
      aerial:{base:aerial,pitch:[-25,-7]},
      meadow:{base:fromGround(-2.31,10.62,1.44,2.08,2.20,1.06),pitch:[-16,12]},
      cabin:{base:fromGround(7.25,4.42,1.47,2.88,1.27,3.31),pitch:[-17,16]},
      peaks:{base:fromGround(-8.62,8.73,1.56,-12.8,4.51,-35),pitch:[-16,20]},
      pond:{base:fromGround(-4.46,14.10,.63,-24.2,-.59,-38),pitch:[-16,11]},
      grove:{base:fromGround(9.12,-2.15,1.52,2.52,2.01,2.25),pitch:[-13,15]},
      pasture:{base:fromGround(-10.92,6.82,1.40,.60,1.56,2.20),pitch:[-17,13]},
      door:{base:pad,pitch:[-14,9]},
      inside:{base:room,pitch:[-28,30]}
    };
    const aerialRoute=new T.SplineCurve([
      new T.Vector2(aerial.x,aerial.z),new T.Vector2(6.04,18.18),
      new T.Vector2(2.49,14.08),new T.Vector2(-1.04,11.36)
    ]);
    const aerialClearance=aerial.y-W.height(aerial.x,aerial.z);
    const approachLength=18, landingHeight=2.30;
    const segments=barriers.flatMap((line)=>line.slice(1).map(([x,z],i)=>{
      const [ax,az]=line[i], dx=x-ax, dz=z-az;
      return {ax,az,dx,dz,lengthSquared:dx*dx+dz*dz};
    })).filter((segment)=>segment.lengthSquared>0);
    let view={...aerial}, mode='aerial', preset='aerial', location='outside';
    let move=null, queuedView=null, open=0, light=0, fade=0;
    let goal, controls, grounded=false, eyeHeight=1.46, groundTravel=false, seated=false;
    const desk=studio.poses.find(point=>point.id==='desk');
    resetControls();

    function resetControls() {
      const {base}=profiles[mode];
      controls={yaw:0,pitch:0,travel:0,x:base.x,z:base.z};
      goal={...controls};
      grounded=mode!=='aerial';
      eyeHeight=base.y-terrainAt(base.x,base.z);
    }

    function freePose(input) {
      const profile=profiles[mode], {base}=profile;
      const yaw=base.yaw+input.yaw;
      if(mode==='inside') {
        return {x:input.x,y:input.y??base.y,z:input.z,yaw,pitch:base.pitch+input.pitch};
      }
      if(grounded) {
        return {x:input.x,y:groundEye(input.x,input.z)+eyeHeight,z:input.z,yaw,pitch:base.pitch+input.pitch};
      }
      const t=input.travel/approachLength;
      const path=aerialRoute.getPointAt(t);
      const radius=mix(14,.52,smooth(t,0,1));
      const x=path.x+radius*(Math.sin(base.yaw)-Math.sin(yaw));
      const z=path.y+radius*(Math.cos(yaw)-Math.cos(base.yaw));
      const clearance=mix(aerialClearance,1.46,smooth(t,0,1));
      const [low,high]=pitchLimits(input.travel);
      return {x,y:groundEye(x,z)+clearance,z,yaw,pitch:base.pitch+clamp(input.pitch,low,high)};
    }

    function canEnter() {
      if(move || !grounded || Math.hypot(goal.x-controls.x,goal.z-controls.z)>.025 ||
        (location!=='door' && location!=='outside')) return false;
      const dx=view.x-threshold.x, dy=view.y-threshold.y, dz=view.z-threshold.z;
      return dz>.27 && dz<1.49 && Math.abs(dx)<.61 && Math.hypot(dx,dy,dz)<2.04;
    }

    function finish(place, nextMode) {
      mode=nextMode;
      location=place;
      resetControls();
      view=freePose(controls);
      move=null;
    }

    function setView(name,now) {
      if(!profiles[name] || name==='door' || name==='inside') return;
      if(location==='inside' || location==='entering' || location==='exiting'){
        queuedView=name;
        if(location==='inside') exit(now);
        return;
      }
      const start={...view};
      const end=profiles[name].base;
      const switchMode=()=>{
        preset=name;
        finish('outside',name);
      };
      if(reduceMotion()){
        switchMode();
        fade=0;
        return;
      }
      const far=Math.hypot(start.x-end.x,start.y-end.y,start.z-end.z)>2.3
        || Math.abs(angleBetween(start.yaw,end.yaw))>rad(42);
      move={kind:far?'fade':'preset',started:now,duration:far?360:220,
        sample:(t)=>blend(start,end,smooth(t,0,1)),end:switchMode,next:name,start,switched:false};
    }

    function walk(now,startT) {
      if(move || location==='inside' || !nearGround()) return;
      const start={...view};
      const first=clamp(startT,.015,.65);
      const last=.87;
      const follow=(t)=>{
        const point=W.trail.getPointAt(t);
        const doorstep=smooth(t,.73,last);
        const x=mix(point.x,threshold.x,doorstep), z=mix(point.y,padZ,doorstep);
        const y=groundEye(x,z)+padEye;
        const ahead=W.trail.getPointAt(Math.min(.85,t+.20));
        const lookYaw=angleBetween(0,Math.atan2(ahead.x-point.x,point.y-ahead.y));
        return {x,y,z,yaw:mix(clamp(lookYaw,rad(-14),rad(34)),pad.yaw,smooth(t,.55,last)),
          pitch:mix(rad(-7),pad.pitch,doorstep)};
      };
      location='walking';
      preset='meadow';
      move={kind:'walk',started:now,duration:3150,
        sample(t) {
          const merge=.23;
          if(t<merge) {
            const approach=blend(start,follow(first),smooth(t,0,merge));
            approach.y=Math.max(approach.y,groundEye(approach.x,approach.z)+1.40);
            return approach;
          }
          return follow(mix(first,last,smooth(t,merge,1)));
        },
        end:()=>finish('door','door')};
    }

    function enter(now) {
      if(!canEnter()) return false;
      const start={...view};
      location='entering';
      move={kind:'enter',started:now,duration:1370,
        sample(t) {
          const p=smooth(t,.16,1), align=smooth(t,0,.40);
          return {
            x:mix(mix(start.x,threshold.x,align),room.x,smooth(p,.53,1)),
            y:mix(start.y,room.y,smooth(t,.10,.66)),
            z:mix(start.z,room.z,p),
            yaw:start.yaw+angleBetween(start.yaw,room.yaw)*smooth(t,0,.48),
            pitch:mix(start.pitch,room.pitch,smooth(t,0,.65))
          };
        },
        end:(time)=>{
          finish('inside','inside');
          if(queuedView) exit(time);
        }};
      return true;
    }

    function exit(now) {
      if(location!=='inside') return;
      if(move?.kind==='room')stopMove(false);
      if(move)return;
      const door=studio.poses.find(point=>point.id==='door');
      if(seated||Math.hypot(view.x-door.world.x,view.z-door.world.z)>.30) {
        goInside(door,now,exit);
        return;
      }
      const start={...view};
      location='exiting';
      move={kind:'exit',started:now,duration:1260,
        sample(t){
          const align=smooth(t,0,.36), p=smooth(t,.27,1);
          const yaw=start.yaw+angleBetween(start.yaw,pad.yaw)*smooth(t,0,.77);
          return {x:mix(start.x,pad.x,align), y:mix(start.y,pad.y,smooth(t,.43,.93)), z:mix(start.z,pad.z,p),
            yaw,pitch:mix(start.pitch,pad.pitch,smooth(t,0,.94))};
        },
        end:(time)=>{
          finish('door','door');
          if(queuedView) {
            const next=queuedView;
            queuedView=null;
            setView(next,time);
          }
        }};
    }

    function nearGround() {
      return location!=='inside' && location!=='entering' && location!=='exiting' &&
        (grounded || location==='walking');
    }

    function pitchLimits(travel=goal.travel) {
      const profile=profiles[mode];
      if(mode!=='aerial') return profile.pitch.map((value)=>rad(value)-profile.base.pitch);
      if(grounded) return [rad(-16)-aerial.pitch,rad(12)-aerial.pitch];
      const near=smooth(travel/approachLength,.40,1);
      return [rad(mix(profile.pitch[0],-16,near))-aerial.pitch,rad(mix(profile.pitch[1],2,near))-aerial.pitch];
    }

    function reversePending(key,delta) {
      const ahead=goal[key]-controls[key];
      if(delta*ahead<0) goal[key]=controls[key];
    }

    function rotate(dx,dy,type) {
      if(move) return;
      const sensitivity=rad(type==='touch'?.098:.10);
      const yawLimit=grounded?Infinity:rad(45);
      const maxLag=rad(10.5);
      const turn=-dx*sensitivity, tilt=dy*sensitivity;
      const [low,high]=pitchLimits();
      if(turn) {
        reversePending('yaw',turn);
        goal.yaw=clamp(goal.yaw+turn,Math.max(-yawLimit,controls.yaw-maxLag),Math.min(yawLimit,controls.yaw+maxLag));
      }
      if(tilt) {
        reversePending('pitch',tilt);
        goal.pitch=clamp(goal.pitch+tilt,low,high);
        goal.pitch=clamp(goal.pitch,controls.pitch-maxLag,controls.pitch+maxLag);
      }
    }

    function stopRotation() {
      goal.yaw=controls.yaw;
      goal.pitch=controls.pitch;
    }

    function indoorClear(x,z) {
      const px=x-origin.x,pz=z-origin.z;
      if(px<-1.50||px>1.50||pz<-1.30||pz>1.34)return false;
      return ![...indoorWalls,doorLane].some(({x0,z0,x1,z1})=>
        px>x0-.10&&px<x1+.10&&pz>z0-.10&&pz<z1+.10);
    }

    function clearLine(a,b) {
      const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.045);
      for(let i=1;i<=n;i++){
        if(!indoorClear(mix(a.x,b.x,i/n),mix(a.z,b.z,i/n)))return false;
      }
      return true;
    }

    function roomRoute(start,destination) {
      const corners=[...indoorWalls,doorLane].flatMap(({x0,z0,x1,z1})=>
        [x0-.14,x1+.14].flatMap(x=>[z0-.14,z1+.14].map(z=>({x:x+origin.x,z:z+origin.z}))));
      const nodes=[start,destination,...corners.filter(p=>indoorClear(p.x,p.z))];
      const seen=new Set(),cost=Array(nodes.length).fill(Infinity),previous=[];
      cost[0]=0;
      while(!seen.has(1)){
        let current=-1;
        cost.forEach((value,i)=>{if(!seen.has(i)&&value<(cost[current]??Infinity))current=i;});
        if(current<0)return [];
        seen.add(current);
        for(let i=1;i<nodes.length;i++){
          if(seen.has(i)||!clearLine(nodes[current],nodes[i]))continue;
          const d=cost[current]+Math.hypot(nodes[i].x-nodes[current].x,nodes[i].z-nodes[current].z);
          if(d<cost[i]){cost[i]=d;previous[i]=current;}
        }
      }
      const path=[];
      for(let i=1;i!==undefined;i=previous[i])path.unshift(nodes[i]);
      return path;
    }

    function settleInside(destination) {
      view={...destination};
      controls.x=view.x;controls.y=view.y;controls.z=view.z;
      controls.yaw=angleBetween(room.yaw,view.yaw);controls.pitch=view.pitch-room.pitch;
      goal={...controls};move=null;
    }

    function stationPose(point) {
      const destination=pose(point.world.x,room.y,point.world.z,point.look.x,point.look.y,point.look.z);
      destination.pitch=clamp(destination.pitch,rad(-28),rad(30));
      return destination;
    }

    function roundRoomPath(path) {
      const result=[path[0]];
      for(let i=1;i<path.length-1;i++){
        const a=path[i-1],b=path[i],c=path[i+1];
        const before=Math.min(.30,.14/Math.hypot(b.x-a.x,b.z-a.z));
        const after=Math.min(.30,.14/Math.hypot(c.x-b.x,c.z-b.z));
        const u={x:mix(b.x,a.x,before),z:mix(b.z,a.z,before)};
        const v={x:mix(b.x,c.x,after),z:mix(b.z,c.z,after)};
        const curve=[u];
        for(let j=1;j<=6;j++){
          const t=j/6;
          curve.push({x:mix(mix(u.x,b.x,t),mix(b.x,v.x,t),t),z:mix(mix(u.z,b.z,t),mix(b.z,v.z,t),t)});
        }
        if(curve.slice(1).every((point,j)=>clearLine(curve[j],point)))result.push(...curve);
        else result.push(b);
      }
      result.push(path.at(-1));
      return result;
    }

    function walkTime(t) {
      const ramp=.17, scale=1/(1-ramp);
      if(t<ramp)return t*t*scale/(2*ramp);
      if(t>1-ramp)return 1-(1-t)**2*scale/(2*ramp);
      return (t-ramp/2)*scale;
    }

    function roomWalk(start,destination,path) {
      const distances=[0];
      for(let i=1;i<path.length;i++)distances.push(distances[i-1]+Math.hypot(path[i].x-path[i-1].x,path[i].z-path[i-1].z));
      const total=distances.at(-1);
      const position=distance=>{
        const s=clamp(distance,0,total);
        let i=1;
        while(i<path.length-1&&s>distances[i])i++;
        const a=path[i-1],b=path[i],t=(s-distances[i-1])/(distances[i]-distances[i-1]||1);
        return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t)};
      };
      return {duration:clamp(total*925+380,410,3800),sample(t){
        if(total<.02)return blend(start,destination,smooth(t,0,1));
        const walk=walkTime(clamp((t-.12)/.76,0,1));
        const distance=walk*total, at=position(distance), ahead=position(distance+.24), behind=position(distance-.09);
        const yaw=Math.atan2(ahead.x-behind.x,behind.z-ahead.z);
        const travelYaw=start.yaw+angleBetween(start.yaw,yaw)*smooth(t,0,.24);
        const arrival=smooth(t,.67,1);
        const drift=reduceMotion()?0:Math.sin(distance*2*Math.PI/.48)*.012*smooth(walk,0,.15)*(1-smooth(walk,.8,1));
        return {...at,y:room.y+drift,yaw:travelYaw+angleBetween(travelYaw,destination.yaw)*arrival,
          pitch:mix(mix(start.pitch,rad(-3),smooth(t,0,.35)),destination.pitch,arrival)};
      }};
    }

    function startRoomMotion(now,phases,destination,done) {
      const duration=phases.reduce((elapsed,phase)=>elapsed+phase.duration,0);
      let index=0, phaseStart=0;
      move={kind:'room',started:now,duration,sample(t){
        const elapsed=t*duration;
        while(index<phases.length-1 && elapsed>=phaseStart+phases[index].duration){
          phases[index].sample(1);
          phaseStart+=phases[index].duration;
          index++;
        }
        return phases[index].sample(clamp((elapsed-phaseStart)/phases[index].duration,0,1));
      },end(time){
        settleInside(destination);
        if(done)done(time);
        else if(queuedView)exit(time);
      }};
    }

    function seatedPose(){
      const {x,y,z}=studio.seat;
      return pose(x,y,z,origin.x-.885,origin.y+1.38,origin.z-1.24);
    }

    function standUp(now,done) {
      const start={...view}, above={...start,y:room.y}, side=stationPose(desk);
      seated=false;
      startRoomMotion(now,[
        {duration:460,sample(t){studio.setChairPull(1);return blend(start,above,smooth(t,0,1));}},
        {duration:380,sample(t){return blend(above,side,smooth(t,0,1));}},
        {duration:480,sample(t){studio.setChairPull(1-smooth(t,0,1));return side;}}
      ],side,done);
    }

    function goInside(point,now,done) {
      if(location!=='inside')return;
      if(move?.kind==='room')stopMove(false);
      if(move)return;
      if(seated){
        if(point===desk){done?.(now);return;}
        standUp(now,time=>goInside(point,time,done));
        return;
      }
      const start={...view}, destination=stationPose(point), path=roomRoute(start,destination);
      if(!path.length)return;
      const walking=roomWalk(start,destination,roundRoomPath(path));
      if(point!==desk){startRoomMotion(now,[walking],destination,done);return;}
      const seat=seatedPose(), above={...seat,y:room.y,pitch:rad(-10)};
      const glance=pose(destination.x,destination.y,destination.z,seat.x,origin.y+1.23,seat.z-.22);
      glance.pitch=clamp(glance.pitch,rad(-27),rad(0));
      startRoomMotion(now,[walking,
        {duration:260,sample(t){return blend(destination,glance,smooth(t,0,1));}},
        {duration:560,sample(t){studio.setChairPull(smooth(t,0,1));return glance;}},
        {duration:510,sample(t){return blend(glance,above,smooth(t,0,1));}},
        {duration:570,sample(t){return blend(above,seat,smooth(t,0,1));}}
      ],seat,time=>{
        seated=true;
        if(done)done(time);
        if(queuedView)exit(time);
      });
    }

    function stepInside(forward,side,distance) {
      if(move||location!=='inside')return;
      if(seated){standUp(performance.now());return;}
      const yaw=room.yaw+controls.yaw;
      const dx=(Math.sin(yaw)*forward+Math.cos(yaw)*side)*distance;
      const dz=(-Math.cos(yaw)*forward+Math.sin(yaw)*side)*distance;
      const x=goal.x+dx,z=goal.z+dz;
      if(clearLine(controls,{x,z})){goal.x=x;goal.z=z;return;}
      if(clearLine(controls,{x,z:goal.z}))goal.x=x;
      if(clearLine(controls,{x:goal.x,z}))goal.z=z;
    }

    function pauseIndoor() {
      if(location==='inside'&&!move)goal={...controls};
    }

    function stopMove(clearQueue=true) {
      if(!move)return;
      if(move.kind==='room'&&studio.chairPull>0){
        studio.setChairPull(0);
        seated=false;
        settleInside(stationPose(desk));
        if(clearQueue)queuedView=null;
        return;
      }
      const crossing=location==='entering'||location==='exiting';
      const inside=location==='inside'||(crossing&&view.z<threshold.z);
      if(location==='walking'||crossing){
        mode=inside?'inside':'door';
        location=inside?'inside':'door';
        resetControls();
      }
      if(grounded){
        const base=profiles[mode].base;
        controls.x=view.x;controls.z=view.z;
        controls.yaw=angleBetween(base.yaw,view.yaw);
        controls.pitch=view.pitch-base.pitch;
        if(inside)controls.y=room.y;
        else eyeHeight=view.y-groundEye(view.x,view.z);
      }
      goal={...controls};
      if(clearQueue)queuedView=null;
      move=null;
      fade=0;
    }

    function segmentDistanceSquared(x,z,{ax,az,dx,dz,lengthSquared}) {
      const t=clamp(((x-ax)*dx+(z-az)*dz)/lengthSquared,0,1);
      return (x-ax-t*dx)**2+(z-az-t*dz)**2;
    }

    function obstacleAt(x,z,fromX,fromZ) {
      if(x<-18.5 || x>17 || z<-8 || z>25) return true;
      const shore=W.pondDistance(x,z);
      if(shore<1.07 && shore<W.pondDistance(fromX,fromZ)) return true;
      if(x>bounds.left-.15 && x<bounds.right+.15 && z>bounds.back-.15 && z<bounds.near+.19) return true;
      for(const segment of segments) {
        const distance=segmentDistanceSquared(x,z,segment);
        if(distance<.30**2 && distance<segmentDistanceSquared(fromX,fromZ,segment)) return true;
      }
      return Math.abs(groundEye(x,z)-groundEye(fromX,fromZ))>.18;
    }

    function walkGround(fromX,fromZ,toX,toZ) {
      const steps=Math.max(1,Math.ceil(Math.hypot(toX-fromX,toZ-fromZ)/.085));
      let x=fromX, z=fromZ;
      for(let i=1;i<=steps;i++) {
        const xx=mix(fromX,toX,i/steps), zz=mix(fromZ,toZ,i/steps);
        if(obstacleAt(xx,zz,x,z)) break;
        x=xx;
        z=zz;
      }
      return {x,z};
    }

    function dolly(amount) {
      if(move || !amount) return;
      const step=clamp(amount,-1.55,1.55);
      if(grounded) {
        const inside=mode==='inside';
        const distance=step*(inside?.44:.72);
        const yaw=profiles[mode].base.yaw+controls.yaw;
        const dx=Math.sin(yaw)*distance,dz=-Math.cos(yaw)*distance;
        if(!inside) {
          const ahead=(goal.x-controls.x)*dx+(goal.z-controls.z)*dz;
          const from=ahead<0?controls:goal;
          const offsetX=from.x+dx-controls.x,offsetZ=from.z+dz-controls.z;
          const limit=Math.min(1,.86/Math.hypot(offsetX,offsetZ));
          const next=walkGround(controls.x,controls.z,controls.x+offsetX*limit,controls.z+offsetZ*limit);
          goal.x=next.x;
          goal.z=next.z;
          return;
        }
        stepInside(Math.sign(step),0,Math.min(Math.abs(distance),.13));
      } else {
        reversePending('travel',step);
        goal.travel=clamp(goal.travel+step*2.23,Math.max(0,controls.travel-2.7),Math.min(approachLength,controls.travel+2.7));
      }
    }

    function updateFree(dt,reduced) {
      const oldX=controls.x,oldZ=controls.z;
      const easing=reduced?1:1-Math.exp(-dt*29);
      const [low,high]=pitchLimits();
      goal.pitch=clamp(goal.pitch,low,high);
      for(const key of ['yaw','pitch',...(grounded?['x','z']:['travel'])]) {
        const gap=goal[key]-controls[key];
        const angular=key==='yaw'||key==='pitch';
        const speed=angular?rad(150):grounded?6.2:18;
        const advance=clamp(gap*easing,-speed*dt,speed*dt);
        controls[key]=reduced||Math.abs(gap)<(angular?.00045:.004)?goal[key]:controls[key]+advance;
      }
      if(grounded && Math.abs(controls.yaw)>Math.PI*4) {
        const revolutions=Math.round(controls.yaw/(Math.PI*2))*Math.PI*2;
        controls.yaw-=revolutions;
        goal.yaw-=revolutions;
      }
      if(grounded && mode==='aerial') eyeHeight=mix(eyeHeight,1.46,reduced?1:1-Math.exp(-dt*5));
      view=freePose(controls);
      if(!grounded && view.y-groundEye(view.x,view.z)<=landingHeight) {
        grounded=true;
        eyeHeight=view.y-groundEye(view.x,view.z);
        controls.x=goal.x=view.x;
        controls.z=goal.z=view.z;
        controls.pitch=goal.pitch=view.pitch-aerial.pitch;
      } else {
        groundTravel=grounded && mode!=='inside' && Math.hypot(controls.x-oldX,controls.z-oldZ)>.002;
      }
      if(mode==='door') location=Math.hypot(view.x-threshold.x,view.z-threshold.z)<1.56?'door':'outside';
    }

    function update(now,dt) {
      groundTravel=false;
      const reduced=reduceMotion();
      const active=move;
      let openingProgress=null;
      if(active) {
        const p=reduced?1:clamp((now-active.started)/active.duration,0,1);
        if(active.kind==='fade' && !reduced){
          fade=p<.5?smooth(p,0,.5):1-smooth(p,.5,1);
          if(p>=.5 && !active.switched) {
            active.switched=true;
            mode=active.next;
            preset=active.next;
            location='outside';
            resetControls();
          }
          view=p<.5?active.start:freePose(controls);
        } else {
          fade=0;
          view=active.sample(p);
        }
        if(active.kind==='enter' && !reduced) openingProgress=p;
        if(p===1) active.end(now);
      } else {
        fade=0;
        updateFree(dt,reduced);
      }
      const doorOpen=location==='inside'||location==='exiting';
      open=openingProgress!==null?smooth(openingProgress,0,.32):doorOpen?1:Math.max(0,open-dt*4.9);
      light=openingProgress!==null?Math.sin(Math.PI*smooth(openingProgress,0,.8))*10:Math.max(0,light-dt*18);
      camera.position.set(view.x,view.y,view.z);
      const cosine=Math.cos(view.pitch);
      direction.set(Math.sin(view.yaw)*cosine,Math.sin(view.pitch),-Math.cos(view.yaw)*cosine);
      camera.lookAt(direction.add(camera.position));
      lens();
      camera.updateMatrixWorld();
    }

    function resize(width,height) {
      const ratio=width/height;
      camera.aspect=ratio;
      if(location!=='inside'&&location!=='exiting')room.yaw=entryYaw-(ratio<.8?.19:0);
      lens();
      camera.updateProjectionMatrix();
    }
    function lens() {
      const indoors=location==='inside'||location==='entering'||location==='exiting';
      const sitting=indoors?smooth(room.y-view.y,0,room.y-studio.seat.y):0;
      const framing=indoors?mix(.385,.64,sitting):.365;
      const fov=camera.aspect<1?T.MathUtils.radToDeg(2*Math.atan(framing/Math.max(.49,camera.aspect))):indoors?56:46;
      if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
    }
    function reset(now){ setView('aerial',now); }
    return {
      update,resize,rotate,stopRotation,dolly,setView,reset,walk,enter,exit,nearGround,canEnter,goInside,stepInside,pauseIndoor,stopMove,
      get preset(){return preset;},get location(){return location;},
      get moving(){return Boolean(move);},get seated(){return seated;},get relocating(){return move?.kind==='fade'||move?.kind==='preset';},
      get groundTravel(){return groundTravel;},get open(){return open;},get light(){return light;},get fade(){return fade;}
    };
  };
})();
