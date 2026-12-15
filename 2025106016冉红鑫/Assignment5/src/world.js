(() => {
  'use strict';

  const T = window.THREE;
  const W = window.Alpine = {};
  const color = W.color = (value) => new T.Color(value);
  const mix = W.mix = T.MathUtils.lerp;
  const clamp = W.clamp = T.MathUtils.clamp;
  const smooth = W.smooth = T.MathUtils.smoothstep;
  const makeRandom = W.random = (seed) => () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const fract = (x) => x - Math.floor(x);
  function noise(x, y) {
    const a = Math.floor(x);
    const b = Math.floor(y);
    const u = smooth(x - a, 0, 1);
    const v = smooth(y - b, 0, 1);
    const hash = (i, j) => fract(Math.sin(i * 127.1 + j * 311.7) * 43758.5453);
    return mix(mix(hash(a, b), hash(a + 1, b), u), mix(hash(a, b + 1), hash(a + 1, b + 1), u), v);
  }

  const peaks = [
    [-23,-38,20,18,18,.27,.8],[-17,-43,18,16,16,.25,2],[-30,-47,17,16,19,-.19,1.3],
    [-36,-44,13,18,14,.30,3.1],[-12,-47,13,14,12,.20,4],[-7,-68,15,19,15,.13,1],
    [4,-74,19,20,16,.12,3],[14,-72,20,18,16,-.19,4],[24,-64,18,20,16,-.12,1.7],
    [22,-34,17,18,18,-.44,3.1],[30,-39,19,20,16,-.32,1],[18,-43,14,13,15,-.23,1.5],
    [36,-21,11,19,21,-.47,2],[-31,-19,10,23,18,.34,3],[-17,-17,6.8,14,13,.47,2.8],
    [16,-13,5.5,12,13,-.33,2.1],[-24,13,4.4,19,19,.28,2.2],[22,17,4.7,15,20,.31,1],
    [-43,24,13,18,26,.34,3],[-34,44,15,22,24,.2,3.4],[-11,53,11,18,21,.24,4],
    [17,60,14,24,25,-.25,2],[35,40,15,20,19,-.13,3],[54,6,17,23,28,.2,1.5],
    [-60,-6,20,24,29,.2,.9],[-48,-73,24,25,22,.44,2],[46,-73,22,27,26,-.17,3.1],
    [-7.2,8.8,1.31,4.8,4.1,.02,2.2],[8.4,5.9,1.36,5.6,4.8,.28,2.8]
  ];

  const pond = W.pond = {x:-6.48,z:11.85,rx:3.27,rz:2.60,level:.62};
  W.pondDistance = (x,z) => {
    const a=(x-pond.x)/pond.rx, b=(z-pond.z)/pond.rz;
    const angle=Math.atan2(b,a);
    return Math.hypot(a,b)/ (1+.084*Math.sin(angle*3+.5)+.043*Math.sin(angle*5-1.2));
  };

  W.height = function height(x, z) {
    const broad = .47 - Math.tanh(x/16)*.93 + Math.tanh(z/25)*.54 + .19 * Math.sin(x * .48 + z * .34)
      + .13 * Math.cos(z * .76 - x * .155) + .095 * Math.sin(z * 1.05 + x * .92)
      + (noise(x * .75, z * .75) - .5) * .15 - 2.25 * (1-smooth(z,-32,-4))*(1-smooth(Math.abs(x),5,20))
      + (noise(x*.045,z*.045)-.5)*2.8*smooth(Math.hypot(x,z),11,37);
    let ridge = 0;
    for (const [cx, cz, height, rx, rz, lean, phase] of peaks) {
      const v = (z - cz) / rz;
      const u = (x - cx - (z - cz) * lean) / rx;
      if (Math.abs(u)>1.62 || Math.abs(v)>1.62) continue;
      const theta = Math.atan2(v, u);
      const radius = Math.hypot(u, v);
      const ribs = .91 + .115 * Math.cos(theta * 4 + phase) + .061 * Math.cos(theta * 9 - phase)
        + .038 * Math.sin(theta * 15 + 2 * phase);
      const profile = Math.max(0, 1 - radius * ribs);
      const summit = height * Math.pow(profile, 1.28);
      ridge = Math.max(ridge, summit);
    }
    const cliff = (noise(x * 1.65 + z * .34, z * 2.40) - .48) * .45
      + (noise(x * 3.85, z * 4.1 + x * .15) - .5) * .23
      + Math.sin(13 * x + 7.5 * z + noise(x * .65, z * .62) * 8) * .080;
    const strata=(noise(x*.46+z*.31,z*.63)-.48)*1.12+(noise(x*1.25,z*1.4)-.52)*.68;
    const ground=broad + ridge + (cliff+strata)*smooth(ridge,1.7,10);
    if(Math.abs(x-pond.x)>5.6 || Math.abs(z-pond.z)>4.7) return ground;
    const d=W.pondDistance(x,z);
    if(d>1.58) return ground;
    const bowl=pond.level-.56+.56*Math.pow(d,2.3)+(noise(x*2.8,z*2.8)-.5)*.10;
    const outlet=(1-smooth(Math.abs(x+7.25),1.15,3.45))*(1-smooth(Math.abs(z-9.04),.75,2.25));
    const bank=mix(ground,Math.min(.71,ground),outlet*.985);
    return mix(bowl,bank,smooth(d,1.07,1.54));
  };

  W.cabinSite = { x: 2.35, z: 1.58 };
  const { x: houseX, z: houseZ } = W.cabinSite;
  const trail = new T.SplineCurve([
    new T.Vector2(-1.95, 9.25), new T.Vector2(-1.38, 7.25), new T.Vector2(-.25, 5.75),
    new T.Vector2(1.37, 5.03), new T.Vector2(2.40, 4.57), new T.Vector2(2.98, 3.74),
    new T.Vector2(2.99, 3.02)
  ]);
  W.trail = trail;
  const branch = new T.SplineCurve([
    new T.Vector2(.39,5.39),new T.Vector2(-1.16,5.46),new T.Vector2(-3.76,5.65),
    new T.Vector2(-5.50,6.45),new T.Vector2(-6.91,7.15),new T.Vector2(-8.56,7.68)
  ]);
  W.branch = branch;
  const path = (points)=>new T.SplineCurve(points.map(([x,z])=>new T.Vector2(x,z)));
  const onMain = (t)=>trail.getPointAt(t).toArray();
  const onBranch = (t)=>branch.getPointAt(t).toArray();
  W.spurs = {
    pond:{junction:.045,curve:path([onMain(.045),[-3.22,9.45],[-4.47,9.45],[-5.61,8.75],[-7.2,8.45],[-8.64,8.43]])},
    grove:{junction:.78,curve:path([onMain(.78),[3.54,4.20],[4.68,3.92],[5.92,3.20],[7.64,2.33],[7.87,.0],[7.62,-1.46]])},
    pasture:{junction:.81,curve:path([onBranch(.81),[-7.48,7.4],[-8.80,7.23],[-10.02,6.34],[-11.5,5.77]])}
  };
  const pathSegments = [trail.getSpacedPoints(12),branch.getSpacedPoints(12),[
    new T.Vector2(-4.4,16),new T.Vector2(-3.18,12.40),new T.Vector2(-1.95,9.25)
  ],...Object.values(W.spurs).map(({curve})=>curve.getSpacedPoints(12))];
  const pathPairs = pathSegments.flatMap((line)=>line.slice(1).map((point,i)=>[line[i],point]));
  W.pathDistance = (x, z) => {
    if (x < -12.1 || x > 8.5 || z < -2.2 || z > 16.6) return Infinity;
    let result = Infinity;
    for (const [a,b] of pathPairs) {
      const dx = b.x - a.x;
      const dz = b.y - a.y;
      const t = clamp(((x - a.x) * dx + (z - a.y) * dz) / (dx * dx + dz * dz), 0, 1);
      result = Math.min(result, Math.hypot(x - a.x - dx * t, z - a.y - dz * t));
    }
    return result;
  };

  W.surface = (options = {}) => new T.MeshLambertMaterial(options);
  W.mesh = function mesh(geometry, material, parent, x = 0, y = 0, z = 0) {
    const object = new T.Mesh(geometry, material);
    object.position.set(x, y, z);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  };
  const unitBox = new T.BoxGeometry(1, 1, 1);
  W.box = function box(parent, material, x, y, z, width, height, depth) {
    const object = W.mesh(unitBox, material, parent, x, y, z);
    object.scale.set(width, height, depth);
    return object;
  };

  const glNoise = `
    float hashAlpine(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }
    float noiseAlpine(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      vec2 u = f*f*(3.0-2.0*f);
      return mix(mix(hashAlpine(i), hashAlpine(i+vec2(1.,0.)),u.x),
        mix(hashAlpine(i+vec2(0.,1.)),hashAlpine(i+vec2(1.,1.)),u.x),u.y);
    }
    float pathSegment(vec2 p, vec2 a, vec2 b) {
      vec2 d = b-a, q = p-a;
      return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));
    }
  `;

  function terrainMaterial() {
    const uniforms = {
      lawnLow: { value: color('#426d38') }, lawnHigh: { value: color('#a7b95c') },
      dirt: { value: color('#b99866') }, snowTint: { value: color('#d8e6ea') },
      snowLine: { value: 4.68 }, snowField: { value: 0 }, thaw: { value: 0 }, wet: { value: 0 }
    };
    const material = W.surface({ flatShading: true });
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAlpine;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlpine = position;');
      const pathLines = pathPairs.map(([a,p]) => {
        return `pd = min(pd, pathSegment(p, vec2(${a.x.toFixed(4)},${a.y.toFixed(4)}), vec2(${p.x.toFixed(4)},${p.y.toFixed(4)})));`;
      }).join('\n');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vAlpine;
        uniform vec3 lawnLow, lawnHigh, dirt, snowTint;
        uniform float snowLine, snowField, thaw, wet;
        ${glNoise}
      `).replace('#include <color_fragment>', `#include <color_fragment>
        vec2 p = vAlpine.xz;
        float altitude = vAlpine.y;
        float pigment = noiseAlpine(p*.50)*.51 + noiseAlpine(p*2.3)*.31 + noiseAlpine(p*12.)*.18;
        float bristles = noiseAlpine(vec2(p.x*36.+p.y*13., p.y*14.));
        vec3 grass = mix(lawnLow, lawnHigh, smoothstep(.20,.83,pigment));
        grass *= .83 + .30*bristles;
        float pd = 20.;
        if (p.x > -12.1 && p.x < 8.5 && p.y > -2.2 && p.y < 16.7) { ${pathLines} }
        float grit = noiseAlpine(p * 28.);
        float path = (1. - smoothstep(.27,.49,pd+(grit-.53)*.15)) * (1.-smoothstep(14.4,16.4,p.y));
        float pathGrain = .76 + .34*grit + .14*noiseAlpine(p*4.5);
        vec3 soil = dirt * pathGrain * (1.-wet*.17);
        vec3 land = mix(grass, soil, path);
        vec2 basin=(p-vec2(${pond.x},${pond.z}))/vec2(${pond.rx},${pond.rz});
        float bearing=atan(basin.y,basin.x);
        float bank=length(basin)/(1.+.084*sin(bearing*3.+.5)+.043*sin(bearing*5.-1.2));
        vec3 riverBed=mix(vec3(.083,.15,.134),vec3(.195,.147,.091),smoothstep(.48,1.11,bank));
        land=mix(land,riverBed*(.71+.38*grit+.18*pigment),1.-smoothstep(.94,1.30,bank+(pigment-.5)*.18));
        float distanceFromCabin = length(p);
        float rear = max(1.-smoothstep(-18.,-4.,p.y),smoothstep(14.,34.,distanceFromCabin));
        float farRidge = smoothstep(34.,90.,distanceFromCabin);
        vec3 pine = mix(vec3(.05,.094,.066),vec3(.114,.205,.184),farRidge);
        float forest = noiseAlpine(p*.18)*.72+noiseAlpine(p*3.8)*.28;
        land = mix(land,pine*(.58+.77*forest),rear*(.36+smoothstep(.21,.67,forest)*.63));

        vec3 slope = normalize(cross(dFdx(vAlpine),dFdy(vAlpine)));
        float wall = 1. - abs(slope.y);
        float gully = noiseAlpine(vec2(p.x*3.4 + p.y*.84, p.y*.72) + vec2(0.,altitude*.24));
        float seam = noiseAlpine(vec2(p.x*9.+altitude*.92, p.y*1.7))*.56 + gully*.44;
        float shale = sin(altitude*23. + p.x*7. + p.y*4. + noiseAlpine(p*2.)*7.);
        vec3 rock = mix(vec3(.137,.178,.196),vec3(.351,.385,.383),smoothstep(.14,.85,seam));
        rock *= .83 + shale*.071 + pigment*.31;
        rock = mix(rock, vec3(.300,.414,.484)*(.89+.20*seam),farRidge*.71);
        float limestone = smoothstep(5.,10.0,altitude+(gully-.48)*3.3+wall*2.7);
        land = mix(land,rock,limestone);
        float snow = altitude - (snowLine*2.30+1.5) + (gully-.51)*6.1 + (pigment-.50)*1.95 - wall*4.8;
        float highSnow = smoothstep(-.18,.19,snow) * smoothstep(1.45,2.55,altitude);
        float drift = smoothstep(.34,.75,pigment+noiseAlpine(p*.2)*.25-wall*.12);
        float nearSnow = smoothstep(.77,1.0,snowField+(drift-.52)*.53-(path*.07));
        float melt = thaw*smoothstep(.72,.93,noiseAlpine(p*.82)*.82+drift*.30-path*.36)*.96;
        float snowCover = max(highSnow, max(nearSnow,melt));
        vec3 snowColor = mix(snowTint, vec3(.89,.95,.93), .35+gully*.45) * (.89+.14*pigment);
        snowColor = mix(snowColor,vec3(.57,.73,.83),farRidge*.55);
        diffuseColor.rgb *= mix(land,snowColor,snowCover);
      `);
    };
    return { material, uniforms };
  }

  W.geometry = function geometry(positions, colors) {
    const result = new T.BufferGeometry();
    result.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    if (colors) result.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    result.computeVertexNormals();
    return result;
  };

  W.ground = function ground(scene, compact) {
    const inner=compact?55:83;
    const middle=compact?43:55;
    const outer=compact?28:34;
    const half=inner+middle+outer;
    const axis=(index)=>{
      const signed=index-half;
      const n=Math.abs(signed);
      const distance=n<=inner ? 17*n/inner : n<=inner+middle
        ? 17+40*(n-inner)/middle : 57+74*(n-inner-middle)/outer;
      return Math.sign(signed)*distance;
    };
    const plane=new T.PlaneGeometry(2,2,half*2,half*2);
    const data=plane.attributes.position;
    for(let i=0;i<data.count;i++){
      const x=axis(i%(half*2+1)), z=axis(Math.floor(i/(half*2+1)));
      data.setXYZ(i,x,W.height(x,z),z);
    }
    plane.computeVertexNormals();
    const terrain=terrainMaterial();
    const top=W.mesh(plane,terrain.material,scene);
    top.castShadow=false;
    return terrain.uniforms;
  };

  const dummy = new T.Object3D();
  W.put = function put(mesh, i, x, y, z, sx, sy, sz, yaw = 0, tilt = 0) {
    dummy.position.set(x, y, z);
    dummy.scale.set(sx, sy, sz);
    dummy.rotation.set(0, yaw, tilt);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  };

  W.instances = function instances(parent, geometry, material, count, castShadow = false) {
    const mesh = new T.InstancedMesh(geometry, material, count);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  function plantMaterial(time, amount, growth = { value: 1 }) {
    const material = W.surface({ vertexColors: true, side: T.DoubleSide });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.windTime = time;
      shader.uniforms.plantGrowth = growth;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float windTime;\nuniform float plantGrowth;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec3 root = instanceMatrix[3].xyz;
          float wind = sin(windTime*1.48 + root.x*.83 + root.z*.49)
            + .36*sin(windTime*3.10 + root.z*1.82);
          transformed.x += wind * pow(max(position.y,0.),1.6)*${amount.toFixed(3)};
          transformed.z += wind * max(position.y,0.)*.052;
          transformed *= plantGrowth;
        `);
    };
    material.customProgramCacheKey = () => `breeze-${amount}`;
    return material;
  }

  function coloredGeometry() {
    const positions = [], colors = [];
    return {
      triangle(a, b, c, ca, cb = ca, cc = cb) {
        positions.push(...a, ...b, ...c);
        colors.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
      },
      finish: () => W.geometry(positions, colors)
    };
  }

  function grassGeometry() {
    const geometry = coloredGeometry();
    const r = makeRandom(45);
    const foot = color('#adb087'), crown = color('#ffffe3');
    for (let i = 0; i < 8; i++) {
      const yaw = r() * 6.283, dx = Math.cos(yaw), dz = Math.sin(yaw);
      const x = (r() - .5) * .27, z = (r() - .5) * .27;
      const h = .38 + r() * .63, lean = .12 + r() * .27, w = .025 + r() * .045;
      const a = [x - dz*w, 0, z + dx*w], b = [x + dz*w, 0,z - dx*w];
      const m = [x + dx*lean*.45, h*.54, z + dz*lean*.45];
      const c = [m[0] - dz*w*.56,m[1],m[2]+dx*w*.56], d = [m[0]+dz*w*.56,m[1],m[2]-dx*w*.56];
      geometry.triangle(a, b, c, foot, foot, crown);
      geometry.triangle(b, d, c, foot, crown, crown);
      geometry.triangle(c, d, [x + dx*lean,h,z + dz*lean], crown);
    }
    return geometry.finish();
  }

  function blossomGeometry(type) {
    const g = coloredGeometry();
    const leaf = color('#668144'), stem = color('#587046');
    const ivory = color(type === 0 ? '#ffed7b' : type === 1 ? '#fffbe4' : '#afa0ec');
    const center = color(type === 2 ? '#7866a9' : '#e5ad3e');
    const n = type === 2 ? 2 : 3;
    for (let k = 0; k < n; k++) {
      const x = (k - 1) * .21, z = Math.sin(k * 2) * .11, h = .70 + (k % 2) * .26;
      g.triangle([x-.020,0,z],[x+.019,0,z],[x+.047,h,z],stem);
      g.triangle([x,0,z-.016],[x,0,z+.019],[x+.047,h,z],stem);
      g.triangle([x,.21,z],[x+.18,.36,z+.11],[x+.05,.31,z+.026],leaf);
      g.triangle([x,.36,z],[x-.15,.54,z-.08],[x-.025,.45,z-.014],leaf);
      const tiers = type === 2 ? 5 : 1;
      for (let l = 0; l < tiers; l++) {
        const yy = h - l*.066;
        const radius = type === 2 ? .057 + l*.008 : .17;
        const petals = type === 2 ? 5 : 6;
        for (let i = 0; i < petals; i++) {
          const angle = i / petals * Math.PI * 2 + l*.61;
          const a = Math.cos(angle), b = Math.sin(angle), cx = x+.043;
          const middle = [cx,yy,z];
          const start = [cx+a*radius*.37-b*radius*.24,yy+.023,z+b*radius*.37+a*radius*.24];
          const end = [cx+a*radius*.37+b*radius*.24,yy+.024,z+b*radius*.37-a*radius*.24];
          const tip = [cx+a*radius,yy+.014+Math.cos(angle)*.019,z+b*radius];
          g.triangle(middle, end, start, center, ivory, ivory);
          g.triangle(start, end, tip, ivory);
        }
      }
    }
    return g.finish();
  }

  function coniferGeometry() {
    const g = coloredGeometry();
    const r = makeRandom(17);
    const greens = ['#29483b','#345844','#40694c','#527757','#668763','#45634e'].map(color);
    for (let tier = 0; tier < 11; tier++) {
      const y = .17 + tier*.068, width = .238 * Math.pow(1-tier/11,.82);
      const divisions = tier < 6 ? 13 : 10;
      const crown = [0,y+.23-tier*.006,0];
      for (let i = 0; i < divisions; i++) {
        const angle = i / divisions * 6.283 + tier * .38;
        const end = (i + 1) / divisions * 6.283 + tier*.38;
        const middle = (angle + end) / 2;
        const a = [Math.cos(angle)*width*.73,y+.029,Math.sin(angle)*width*.73];
        const b = [Math.cos(end)*width*.73,y+.029,Math.sin(end)*width*.73];
        const radius = width * (.97+r()*.32);
        const tip = [Math.cos(middle)*radius,y-r()*.047,Math.sin(middle)*radius];
        const light = greens[(i+tier*2) % greens.length];
        g.triangle(crown, tip, a, greens[3], light, greens[2]);
        g.triangle(crown, b, tip, greens[2], greens[1], light);
        g.triangle(tip, b, a, greens[0]);
      }
    }
    return g.finish();
  }

  function coneSnowGeometry() {
    const g = coloredGeometry();
    const cold = color('#a7c3d2'), pale = color('#edf4ee');
    for (let tier = 2; tier < 11; tier += 2) {
      const y = .193 + tier*.068, width = .200*Math.pow(1-tier/11,.82);
      for (let i = 0; i < 9; i++) {
        const a = i/9*6.283+tier*.57, b = (i+1)/9*6.283+tier*.57;
        const tip = [Math.cos(a)*width,y+(i%3)*.012,Math.sin(a)*width];
        const end = [Math.cos(b)*width,y+.019,Math.sin(b)*width];
        g.triangle([0,y+.22-tier*.007,0],end,tip,pale,pale,cold);
      }
    }
    return g.finish();
  }

  W.grow = function grow(scene, compact, time, grassGrowth) {
    const r = makeRandom(5643);
    const tufts = [], flowers = [[], [], []], trees = [];
    for (let i = 0; i < (compact ? 15000 : 27500); i++) {
      const x = (r() - .5) * 27, z = mix(-8.5, 22, Math.pow(r(),1.3));
      if (Math.abs(x-houseX)<2.24 && Math.abs(z-houseZ)<1.89) continue;
      const y = W.height(x,z);
      if (y > 2.22 || W.pondDistance(x,z)<1.03 || W.pathDistance(x,z) < .47 || r() > .40 + noise(x*.5,z*.53)*.70) continue;
      const near = Math.abs(x)<8.8 && z>2 && z<11;
      if (!near && r()<.26) continue;
      const size = mix(.17,.48,Math.pow(r(),1.75)) * (near ? 1.17 : 1.02);
      tufts.push([x,y-.013,z,size*(.8+r()*.65),size,size,r()*6.28]);
    }
    const patches = [
      [-4.4,6.3,2.5,1.8,0], [.25,7.7,1.8,.90,1], [4.75,5.3,1.90,2.10,0],
      [-3.45,3.10,2.2,1.35,1], [6.22,2.85,1.61,1.21,2], [-5.91,7.72,1.38,1.32,2],
      [.13,3.97,1.16,.85,2], [5.38,7.63,1.65,1.10,1], [-7.4,3.92,1.39,1.20,0],
      [-6.33,1.20,1.27,.85,1], [3.00,8.23,1.31,.68,0], [-2.56,7.84,1.29,.89,2],
      [-8.4,8.8,1.8,1.0,1], [-.7,10.5,1.4,1.5,0], [-3.3,9.4,1.5,1.1,2],
      [6.3,6,1.9,1.06,1], [7.3,9.5,1.85,1.55,2], [2.8,10.3,2.1,1.34,0], [-8,5.95,1.61,.91,0],
      [-10.8,5.4,1.6,.97,0],[-9.0,6.0,1.3,1.05,1],[-11.5,7.4,1.6,.88,2],[-3.4,12.6,.65,1.5,1]
    ];
    for (const [cx, cz, dx, dz, type] of patches) {
      for (let i = 0; i < (compact ? 49 : 98); i++) {
        const angle = r()*Math.PI*2, radial = Math.pow(r(),1.04);
        const x = cx+Math.cos(angle)*radial*dx, z = cz+Math.sin(angle)*radial*dz;
        if (W.pathDistance(x,z)<.47 || W.pondDistance(x,z)<1.06 ||
          (Math.abs(x-houseX)<2.13 && Math.abs(z-houseZ)<1.85)) continue;
        const h = .23+Math.pow(r(),1.6)*.35;
        flowers[type].push([x,W.height(x,z)-.004,z,h*(.78+r()*.29),h,h,r()*6.28]);
      }
    }

    const woodland = [
      [-7.05,-2.7,1.77,2.29,54], [-4.56,-2.51,2.42,1.42,44], [-2.21,-3.29,1.52,1.5,25],
      [5.93,-2.33,2.33,1.72,48], [7.52,-.54,1.41,1.45,28], [1.47,-4.26,2.68,1.25,33],
      [-7.77,-4.4,1.1,.86,27], [6.85,-4.8,1.78,1.33,22], [-5.9,-4.45,1.54,.90,25],
      [-11,-5,5,5,55],[-12,-13,6,7,70],[-17,-20,6,7,74],[-24,-27,9,9,88],
      [13,-9,5,7,65],[17,-18,6,6,71],[23,-24,7,9,80],[-31,-15,9,11,70],
      [29,-10,9,15,76],[-19,5,7,11,72],[19,9,7,10,70],[-17,21,10,12,70],[19,25,10,12,80],
      [-3,32,12,7,65],[3,-36,9,11,86],[-17,-42,11,10,87],[17,-42,12,10,87]
    ];
    for (const [cx,cz,dx,dz,count] of woodland) {
      for (let i = 0; i < count * (compact ? .63 : 1); i++) {
        const a = r()*6.283, d = Math.sqrt(r());
        const x = cx+Math.cos(a)*d*dx, z = cz+Math.sin(a)*d*dz, y = W.height(x,z);
        const reflectionGap=z>-31&&z<9.9&&Math.abs(x-(-5.15+(z-12.3)*.355))<2.65;
        if (y>8.2 || reflectionGap || W.pondDistance(x,z)<1.50 || (x>6.2&&x<12&&z>-4.2&&z<4.1) || trees.some((p) => (p[0]-x)**2+(p[2]-z)**2<.14)) continue;
        const height = mix(.72,2.94,Math.pow(r(),1.19)) * (1-smooth(y,4.25,9)*.46);
        trees.push([x,y-.055,z,height*(.70+r()*.36),height,height,r()*6.28]);
      }
    }
    for (const [x,z,h] of [[-13.3,-.61,2.10],[-6.76,.38,1.70],[-12.2,.71,1.34],[-5.80,-.34,1.88],
      [-3.42,-1.1,2.14],[-3.79,-.71,1.25],[11.4,2.23,1.64],[11.8,3.64,1.42],[6.9,-4.8,1.92]]) {
      trees.push([x,W.height(x,z)-.06,z,h*.92,h,h*.92,r()*6.28]);
    }

    const grassMat = plantMaterial(time,.23,grassGrowth);
    const grass = W.instances(scene,grassGeometry(),grassMat,tufts.length);
    const dryGrass = color('#d2ba7c'), freshGrass = color('#81994a');
    const winterGrass = W.instances(scene, grass.geometry, W.surface({ vertexColors:true, side:T.DoubleSide, color:'#9d8858' }), 176);
    for (let i = 0; i < tufts.length; i++) {
      W.put(grass,i,...tufts[i]);
      grass.setColorAt(i,freshGrass.clone().lerp(dryGrass,Math.pow(r(),3)*.66));
    }
    for (let i = 0; i < winterGrass.count; i++) {
      const [x,y,z,sx,sy,sz,yaw] = tufts[Math.floor(i/176*tufts.length)];
      W.put(winterGrass,i,x,y,z,sx*.59,sy*.82,sz*.59,yaw);
    }

    const flowersets = flowers.map((list, type) => {
      const mesh = W.instances(scene,blossomGeometry(type),plantMaterial(time,.28),list.length);
      const tint = color('#fff6c5'), shadow = color('#c6bdac');
      list.forEach((data,i) => {
        W.put(mesh,i,...data);
        mesh.setColorAt(i,tint.clone().lerp(shadow,r()*.60));
      });
      return { mesh,list };
    });
    const pine = W.instances(scene,coniferGeometry(),W.surface({vertexColors:true}),trees.length,true);
    const pineSnow = W.instances(scene,coneSnowGeometry(),W.surface({vertexColors:true}),trees.length);
    const trunks = W.instances(scene,new T.CylinderGeometry(.033,.061,.35,6),W.surface({color:'#695947'}),trees.length);
    trees.forEach(([x,y,z,sx,sy,sz,yaw],i) => {
      W.put(pine,i,x,y,z,sx,sy,sz,yaw);
      W.put(pineSnow,i,x,y,z,sx,sy,sz,yaw);
      W.put(trunks,i,x,y+.17*sy,z,sx,sy,sz,yaw);
      const green = color('#e8ebd6').lerp(color(Math.hypot(x,z) > 15 ? '#94b8b1' : '#8a9b71'), .13+r()*.68);
      pine.setColorAt(i,green);
    });
    return { grass, grassMat, winterGrass, flowersets, pineSnow };
  };

  W.makeRocks = function makeRocks(scene, compact) {
    const rock = W.surface({ flatShading: true });
    const snow = W.surface({ color:'#e8f2f4', flatShading:true, transparent:true, depthWrite:false });
    const r = makeRandom(817);
    const chunks = [];
    for (let i = 0; i < (compact ? 115 : 176); i++) {
      const x = (r()-.5)*17.5, z = mix(-3.1,8.8,r());
      if (Math.abs(x-houseX)<2.21 && Math.abs(z-houseZ)<1.86 || W.pathDistance(x,z)<.49 || W.pondDistance(x,z)<1.29) continue;
      const h = .07+Math.pow(r(),3.4)*.41;
      chunks.push([x,z,h]);
    }
    chunks.push([-4.9,5.5,.51],[-5.46,5.63,.31],[-4.65,5.67,.27],[5.92,4.74,.42],[6.32,4.62,.29],
      [-.73,7.18,.24],[-2.2,7.68,.28],[7.21,7.12,.45],[7.57,7.07,.26],[-6.75,2.6,.37],
      [-8.15,6.36,.48],[-9.10,7.93,.51],[-9.41,8.28,.41],[-7.70,6.03,.29],[-8.45,7.38,.32],
      [-8.77,7.88,.48],[-10.45,7.81,.33],[-9.22,8.57,.30]);
    const shape = new T.IcosahedronGeometry(1,0);
    const bed = W.instances(scene,shape,rock,chunks.length,true);
    const caps = W.instances(scene,shape,snow,chunks.length);
    chunks.forEach(([x,z,h],i) => {
      const y = W.height(x,z), dx = h*(1.04+r()*.89), dz = h*(.68+r()*.66), angle = r()*6.28;
      W.put(bed,i,x,y+h*.12,z,dx,h*.68,dz,angle);
      if (h > .23) W.put(caps,i,x,y+h*.49,z,dx*.73,h*.39,dz*.72,angle);
      else W.put(caps,i,x,-4,z,0,0,0);
      bed.setColorAt(i,color('#71817b').lerp(color('#ada38a'),r()));
    });
    return caps;
  };

  W.footprints = function footprints(scene) {
    const p = [];
    for (let i=0; i<23; i++) {
      const t = .088+i*.038;
      const point = trail.getPointAt(t), tangent=trail.getTangentAt(t);
      const x = point.x + tangent.y*.126*(i%2 ? 1 : -1);
      const z = point.y - tangent.x*.126*(i%2 ? 1 : -1);
      const length = i%2 ? .136 : .153;
      for (let j=0; j<9; j++) {
        const coords = [j,j+1].map((k) => {
          const a = k/9*Math.PI*2, along=Math.cos(a)*length, across=Math.sin(a)*.068;
          const px=x+tangent.x*along+tangent.y*across, pz=z+tangent.y*along-tangent.x*across;
          return [px,W.height(px,pz)+.020,pz];
        });
        p.push(x,W.height(x,z)+.022,z,...coords[1],...coords[0]);
      }
    }
    const prints = W.mesh(W.geometry(p),W.surface({color:'#7f9baa',side:T.DoubleSide,transparent:true,depthWrite:false}),scene);
    prints.castShadow = false;
    return prints;
  };
})();

