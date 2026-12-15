(() => {
  'use strict';
  const T=window.THREE,W=window.Alpine;
  const {mix,random,smooth}=W;
  // A fixed bearing and elevation keep the moon in the sky as the camera moves.
  const moonDirection=W.moonDirection=new T.Vector3(-.208,.151,-1).normalize();

  function moonTexture(){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=236;
    const ctx=canvas.getContext('2d');
    const image=ctx.createImageData(236,236);
    const rng=random(1381);
    const grid=Array.from({length:64*64},()=>rng());
    function noise(x,y,frequency){
      const u=(x+1)*.5*frequency,v=(y+1)*.5*frequency;
      const i=Math.floor(u),j=Math.floor(v);
      const a=smooth(u-i,0,1),b=smooth(v-j,0,1);
      const at=(x,y)=>grid[(x&63)+64*(y&63)];
      return mix(mix(at(i,j),at(i+1,j),a),mix(at(i,j+1),at(i+1,j+1),a),b);
    }
    const craters=Array.from({length:19},()=>[rng()*1.65-.93,rng()*1.77-.85,.024+rng()*.13,.24+rng()*.76]);
    for(let row=0;row<236;row++){
      for(let col=0;col<236;col++){
        const x=(col+.5-118)/104,y=(row+.5-118)/104;
        const dist=Math.hypot(x,y), terminator=Math.hypot(x-.49,y+.35)-.98;
        const alpha=smooth(1-dist,-.006,.008)*smooth(terminator,-.007,.007);
        if(!alpha)continue;
        const maria=noise(x,y,8)*.65+noise(x,y,16)*.35;
        let tone=249-27*smooth(maria,.46,.78)+10*(noise(x,y,44)-.5)+5*(rng()-.5);
        tone-=11*(1-smooth(terminator,0,.27));
        for(const [cx,cy,r,contrast] of craters){
          const edge=Math.hypot(x-cx,y-cy)/r;
          tone+=contrast*(6*(1-smooth(Math.abs(edge-1),.07,.24))-10*(1-smooth(edge,.51,.97)));
        }
        const i=(row*236+col)*4;
        image.data.set([tone+9,tone+3,tone-11,255*alpha],i);
      }
    }
    ctx.putImageData(image,0,0);
    return canvas;
  }

  W.nightSky=function nightSky(ctx){
    const moon=moonTexture(), rng=random(4502);
    const stars=Array.from({length:1850},()=>{
      const angle=rng()*Math.PI*2,elevation=.012+Math.pow(rng(),1.55)*1.37;
      return {x:Math.sin(angle)*Math.cos(elevation), y:Math.sin(elevation),z:Math.cos(angle)*Math.cos(elevation),
        alpha:.17+rng()*.63,size:.29+Math.pow(rng(),6)*.75};
    });
    const rotation=new T.Matrix3(), projected=new T.Vector3();
    function project(x,y,z){
      projected.set(x,y,z).applyMatrix3(rotation);
      if(projected.z>=0)return false;
      projected.x/= -projected.z;
      projected.y/= -projected.z;
      return true;
    }
    return (width,height,camera,night)=>{
      if(!night)return;
      rotation.setFromMatrix4(camera.matrixWorldInverse);
      const scale=height*camera.projectionMatrix.elements[5]*.5;
      ctx.fillStyle='#e6edff';
      for(const {x,y,z,alpha,size} of stars){
        if(!project(x,y,z))continue;
        const sx=width*.5+projected.x*scale,sy=height*.5-projected.y*scale;
        if(sx<0||sx>width||sy<0||sy>height)continue;
        ctx.globalAlpha=alpha*night;
        ctx.beginPath();
        ctx.arc(sx,sy,size,0,Math.PI*2);
        ctx.fill();
      }
      if(project(moonDirection.x,moonDirection.y,moonDirection.z)){
        const x=width*.5+projected.x*scale,y=height*.5-projected.y*scale;
        const radius=scale*.035/-projected.z;
        if(x+radius*2>=0&&x-radius*2<=width&&y+radius*2>=0&&y-radius*2<=height){
          const glow=ctx.createRadialGradient(x-radius*.25,y+radius*.13,radius*.20,x-radius*.25,y+radius*.13,radius*1.75);
          glow.addColorStop(0,'#e6edff30');
          glow.addColorStop(.52,'#c8dcff16');
          glow.addColorStop(1,'#c8dcff00');
          ctx.globalAlpha=night;
          ctx.fillStyle=glow;
          ctx.fillRect(x-radius*2,y-radius*2,radius*4,radius*4);
          const half=radius*118/104;
          ctx.drawImage(moon,x-half,y-half,2*half,2*half);
        }
      }
      ctx.globalAlpha=1;
    };
  };
})();
