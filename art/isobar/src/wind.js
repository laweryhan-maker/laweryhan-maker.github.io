import * as THREE from '../vendor/three.module.min.js';
import {randomSequence, ridgeGust, streaks} from './weather.js';

// Positions in the extraction tool are measured from the top left of the print.
// Static plates and the rig share these units, including after a camera resize.
function plate(scene, map, x, y, z, width, height) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({map, transparent: z > 0, depthWrite: z === 0}));
  mesh.position.set(x + width / 2, 941 - y - height / 2, z);
  mesh.renderOrder = z;
  scene.add(mesh);
  return mesh;
}

// The lower shell is an independent flap. The trouser projection continues
// behind it so that a gust can actually open the hem without stretching the leg.
const fabricVertex = `
  uniform float seconds;
  uniform vec2 lean;
  uniform float cuff;
  uniform float hem;
  uniform float flap;
  varying vec2 at;
  varying vec3 surface;
  varying float load;
  float pin(vec2 p, vec2 c, vec2 r) {
    vec2 delta = (p-c)/r;
    return exp(-dot(delta,delta));
  }
  void main(){
    at = uv;
    vec2 p = vec2(position.x,941.-position.y);
    float x = p.x;
    float y = p.y;
    float torso = smoothstep(968.,1082.,x) * (1.-smoothstep(392.,560.,y));
    float elbow = pin(p,vec2(1075.,384.),vec2(72.,43.));
    float wrist = pin(p,vec2(1350.,411.),vec2(50.,40.));
    float lining = pin(p,vec2(1306.,351.),vec2(73.,67.));
    float hood = pin(p,vec2(1112.,155.),vec2(54.,44.));
    float shoulder = pin(p,vec2(1193.,244.),vec2(94.,60.));
    float shell = (1.-smoothstep(425.,456.,y)) * smoothstep(975.,1008.,x);
    float wave = sin(x*.068-y*.041-seconds*11.5);
    float flutter = sin(y*.13+x*.046-seconds*16.) * .62 + wave*.38;
    // Taper sharply at strap, hood clasp and shoulder seams. The pose never
    // advects the pole, the grip or the iron contact points.
    vec3 moved = position;
    moved.xy += lean * torso;
    float sleeve = (wrist + .64*elbow + .65*lining) * (1.-.87*shoulder);
    moved.xy += cuff * vec2(6.4*sleeve + 3.8*hood, 1.8*elbow - 3.2*wrist);
    moved.xy += abs(cuff)*vec2(2.8,4.0) * flutter * (sleeve + .5*hood);
    moved.z += 4.*shell + 2.5*shoulder + 2.3*wave*shell;
    moved.z += cuff * (8.*sleeve + 5.*hood) * (1.+.28*flutter);
    float edge = y - 429. - .285 * max(0., x-1220.);
    float corner = smoothstep(1189.,1252.,x) * (1.-smoothstep(1314.,1340.,x));
    float free = smoothstep(-44., -2., edge) * corner * flap;
    float pressure = abs(hem) * free;
    moved.x += (hem*8.+abs(hem)*2.5*flutter) * free;
    moved.y += pressure * (14.8 + 3.2*wave + 1.9*flutter) - 1.2*free;
    moved.z += pressure * (13. + 5.*wave);
    surface = moved;
    load = abs(cuff) * (sleeve + .4*hood) + pressure;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(moved,1.);
  }
`;

const fabricFragment = `
  uniform sampler2D plateMap;
  varying vec2 at;
  varying vec3 surface;
  varying float load;
  void main() {
    vec4 color = texture2D(plateMap,at);
    vec3 normal = normalize(cross(dFdx(surface), dFdy(surface)));
    float tension = dot(normal,vec3(-.48,.68,.53));
    float reflection = clamp(1.0 + (tension-.53)*.54*load,.66,1.35);
    gl_FragColor = vec4(color.rgb * reflection, color.a);
    #include <colorspace_fragment>
  }
`;

function fabric(scene, map, x, y, z, controls, flap) {
  const {width,height} = map.image;
  const geometry = new THREE.PlaneGeometry(width,height,
    Math.ceil(width / 6), Math.ceil(height / 6));
  geometry.translate(x + .5*width, 941-y-.5*height, z);
  const material = new THREE.ShaderMaterial({
    uniforms: {...controls, plateMap:{value:map}, flap:{value:flap}},
    vertexShader:fabricVertex,
    fragmentShader:fabricFragment,
    depthWrite:false, transparent:true, side:THREE.DoubleSide
  });
  material.forceSinglePass = true;
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = z;
  scene.add(mesh);
}

// Each link stores angular velocity rather than a world position. Reconstructing
// the chain from angles enforces its rest length even through an abrupt reversal.
function spring(frequency, drag, start = 0) {
  return {
    position:start, velocity:0,
    advance(target, dt) {
      this.velocity += (target - this.position) * frequency**2 * dt;
      this.velocity *= Math.exp(-drag * dt);
      this.position += this.velocity * dt;
    }
  };
}

function cord(scene, {length, width, z, map, knot, angle}) {
  const n = Math.ceil(length / 5);
  const geometry = new THREE.PlaneGeometry(1, 1, n, 1);
  const positions = geometry.attributes.position;
  positions.setUsage(THREE.DynamicDrawUsage);
  const settings = {side:THREE.DoubleSide, transparent:true, depthWrite:false};
  const material = map ? new THREE.MeshBasicMaterial({...settings,map}) : new THREE.ShaderMaterial({
    ...settings,
    vertexShader:`
      varying float lateral;
      void main() {
        lateral = uv.y*4.-2.;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying float lateral;
      void main() {
        float coverage = min(1.4, fwidth(lateral)*.62);
        float alpha = 1. - smoothstep(1.-coverage,1.+coverage,abs(lateral));
        float rim = .011 + .021 * exp(-11.*(lateral-.5)*(lateral-.5));
        gl_FragColor = vec4(rim*vec3(1.,.82,.78),alpha);
        #include <colorspace_fragment>
      }`
  });
  material.forceSinglePass = true;
  const ribbon = new THREE.Mesh(geometry, material);
  ribbon.frustumCulled = false;
  ribbon.renderOrder = z;
  scene.add(ribbon);

  let tip;
  if (knot) {
    const sphere = new THREE.SphereGeometry(knot,12,9);
    const normal = sphere.attributes.normal;
    const colors = new Float32Array(normal.count*3);
    for (let i=0;i<normal.count;i++) {
      const highlight = Math.max(0, normal.getY(i)*.58 - normal.getX(i)*.46 + normal.getZ(i)*.67);
      const value = .007 + .012*highlight + .14*highlight**10;
      colors.set([value,value*.94,value*.9], i*3);
    }
    sphere.setAttribute('color', new THREE.BufferAttribute(colors,3));
    tip = new THREE.Mesh(sphere, new THREE.MeshBasicMaterial({
      transparent:true, depthWrite:false, vertexColors:true
    }));
    tip.renderOrder = z + .1;
    tip.scale.set(1.28,.93,.96);
    scene.add(tip);
  }

  const links = Array.from({length:n}, (_,i) => {
    const s = i/n;
    return spring(28 - 14*s, 24 - 14*s, angle(s, .16, 0));
  });
  function advance(force, t, dt) {
    let previous = angle(0,force,t);
    for (let i=0; i<n; i++) {
      const link = links[i];
      const target = angle(i/n,force,t);
      link.advance(.62*target + .38*previous, dt);
      previous = link.position;
    }
  }
  function attach(x, y, closure) {
    let direction = links[0].position;
    for (let i=0; i<=n; i++) {
      const tangent = i<n ? .5*(direction+links[i].position) : direction;
      const radius = map ? .5*width : width;
      const dx = radius * Math.sin(tangent);
      const dy = radius * Math.cos(tangent);
      positions.setXYZ(i, x+dx, 941-y+dy, z);
      positions.setXYZ(i+n+1, x-dx, 941-y-dy, z);
      if(i<n) {
        direction = links[i].position;
        x += Math.cos(direction)*length/n;
        y += Math.sin(direction)*length/n;
      }
    }
    // The second side of the chin loop must close at the same toggle.
    if (closure) {
      for (let i=1;i<=n;i++) {
        const dx = (closure.x - x) * i/n;
        const dy = (y - closure.y) * i/n;
        for (const j of [i,i+n+1]) {
          positions.setXY(j,positions.getX(j)+dx,positions.getY(j)+dy);
        }
      }
    }
    positions.needsUpdate = true;
    if(tip) {
      tip.position.set(x,941-y,z+1);
      tip.rotation.z = -direction;
    }
    return {x,y};
  }
  return {advance,attach};
}

function harness(scene, strap) {
  const reverse = f => THREE.MathUtils.smoothstep(-f, -.04, .73);
  const hood = [0,1].map(i => cord(scene,{
    length:119-i*22, width:2.05, z:42+i, knot:5.2-i*.55,
    angle(s,f,t) {
      const gust = -.51 + .32*f - 1.82*reverse(f) + .16*i;
      const bow = Math.sin(3.1 + s*7.5 + i*.91)*(.41-i*.1)
        + reverse(f)*Math.cos(s*3.36)*.75;
      const wobble = .14*Math.sin(t*8.8-s*6+i) + .13*Math.sin(t*5.1+i);
      return gust + bow + wobble*(.59+Math.abs(f));
    }
  }));
  const webbing = cord(scene,{
    length:136,width:27,z:21,map:strap,
    angle(s,f,t) {
      const pull = .13 - .082*f - 3.18*reverse(f);
      const wave = Math.sin(7.2*s-2.05) * .36 + .16*Math.sin(11.*t-8.3*s);
      return pull + wave*(1.02-.56*Math.abs(f)) + .07*Math.sin(4.4*t+s*4.);
    }
  });
  const chin = [0,1].map(i => cord(scene,{
    length:33,width:1.58,z:44+i,knot:i===0?3.8:0,
    angle(s,f,t) {
      return 2.01 - .66*f + (i ? .54 : -.54)*Math.cos(s*Math.PI)
        + .17*Math.cos(7.2*t-s*2);
    }
  }));
  return {
    advance(force, t, dt) {
      for(const line of hood) line.advance(force,t,dt);
      webbing.advance(force,t,dt);
      for(const line of chin) line.advance(force,t,dt);
    },
    draw(lean,cuff) {
      hood.forEach((line,i) => line.attach(1138+lean.x+3*cuff,171+i*4-lean.y));
      webbing.attach(949,311);
      const end = chin[0].attach(1047+lean.x*.8,266-lean.y*.8);
      chin[1].attach(1048+lean.x*.8,266-lean.y*.8,end);
    }
  };
}

// Ridge plumes are local emitters. Mid-air crystals and close streaks share
// the same impulse, attenuated by altitude and a travelling turbulent front.
function powder(scene, cloud, wake) {
  const random = randomSequence(4200);
  const far = streaks(scene,2650,5);
  const near = streaks(scene,1200,60);
  const flakes = Array.from({length:3450}, (_,i) => ({
    x:random()*1880-100, y:random()*1860-610,
    depth:i%3===0 ? .62 + random()**3*.38 : .16 + random()*.46,
    phase:random()*Math.PI*2, scale:random()
  }));
  cloud.colorSpace = THREE.NoColorSpace;
  cloud.needsUpdate = true;
  const sources = [[301,492],[376,422],[533,527],[601,607],[660,591],[832,672],
    [962,686],[1032,703],[1169,760],[1289,785],[1472,837],[1564,848]];
  const fog = new THREE.InstancedMesh(new THREE.PlaneGeometry(),
    new THREE.MeshBasicMaterial({alphaMap:cloud,color:0xfff5ed,transparent:true,depthWrite:false}),
    sources.length*3);
  fog.renderOrder = 52;
  fog.frustumCulled = false;
  scene.add(fog);
  const transform = new THREE.Object3D();
  const plumes = Array.from({length:fog.count},(_,i) => ({
    age:random(), distance:(i % 7)*12, speed:.6+random()*.72, angle:.12+random()*.27
  }));
  // A pinch of loose snow lifts off the ridge, then follows the same
  // changing wind as the distant peaks and the climber's jacket.
  const drift=[];
  let nextLift=0;
  function guideContact(x,y,power){
    if(power<.18||nextLift>0)return;
    nextLift=.084;
    for(let i=0;i<3;i++){
      drift.push({x:x+random()*12-6,y,age:0,lift:(62+random()*114)*power,depth:.4+.56*random()});
    }
  }
  function update(dt,time,force,mobile,reduced,front) {
    const strength = Math.abs(force);
    const speed = reduced ? .13 : 1;
    const count = reduced ? 780 : mobile ? 2160 : flakes.length;
    for(let i=0;i<count;i++) {
      const p = flakes[i];
      const d = p.depth;
      const gust = Math.sin(p.y*.012-time*2.5+p.phase*.33);
      const curl = Math.cos(p.x*.007-time*2+p.phase);
      let dx = (force*(1600-620*front) + gust*113 + Math.cos(p.phase)*79)*d;
      let dy = (65 - strength*240 + curl*107 + gust*45 + 430*front)*d;
      // The ring parts loose spindrift in a narrow wake on the ridge.
      if(wake.z>.01){
        const x=p.x-wake.x, y=p.y-wake.y;
        const pressure=1-(x*x+y*y)/(104*104);
        if(pressure>0){
          const impulse=wake.z*pressure*pressure;
          dx+=x*impulse*14;
          dy+=(y-22)*impulse*13;
        }
      }
      p.x += dx*dt*speed;
      p.y += dy*dt*speed;
      if(p.x>1780) p.x-=1880;
      if(p.x<-100) p.x+=1880;
      if(p.y>1250) p.y-=1860;
      if(p.y<-610) p.y+=1860;
      if(!mobile && (p.y < -46 || p.y > 996)) continue;
      const blur = .016 + d*d*.026;
      const opacity = (.15 + p.scale*.39) * (.91+strength*.16);
      const scale = .79 + d*1.25 + d**11*4.0 + front*d*d*2.8;
      const layer = i%3===0 ? near : far;
      layer.add(p.x,p.y,dx*blur,dy*blur+1.6,scale,opacity);
    }
    nextLift-=dt;
    for(let i=drift.length-1;i>=0;i--){
      const p=drift[i];
      p.age+=dt;
      if(p.age>=.48){
        drift.splice(i,1);
        continue;
      }
      const dx=force*1230*p.depth;
      const dy=215*p.age-p.lift;
      p.x+=dx*dt;
      p.y+=dy*dt;
      const opacity=.71*Math.sin(Math.PI*p.age/.48);
      near.add(p.x,p.y,dx*.026,dy*.026,1.1+1.35*p.depth,opacity);
    }
    near.flush();
    far.flush();
    wake.z*=Math.exp(-dt*9);

    fog.material.opacity = (reduced ? .4 : 1)*(.067+.23*strength);
    for(let i=0;i<fog.count;i++){
      const [x,y] = sources[i%sources.length];
      const plume = plumes[i];
      const delta = dt*speed*plume.speed*(.37+strength*.78);
      plume.age += delta;
      if (plume.age>=1) {
        plume.age -= 1;
        plume.distance = 0;
      }
      plume.distance += force*delta*346;
      const age = plume.age;
      const life = Math.sin(age*Math.PI);
      const spread = (268 + age*480) * Math.sqrt(life);
      const lift = 48*age + Math.abs(plume.distance)*plume.angle;
      transform.position.set(x + plume.distance,941-y + lift - 18,52);
      transform.scale.set(spread,(45 + 131*age)*life,1);
      transform.rotation.z = force * (plume.angle + .074*Math.sin(i+time*2.1));
      transform.updateMatrix();
      fog.setMatrixAt(i, transform.matrix);
    }
    fog.instanceMatrix.needsUpdate = true;
  }
  return {update,guideContact};
}

export async function createWind({scene,load}) {
  const [mountain,rock,body,flap,strap,cloud] = await Promise.all(
    ['bg','ledge','body','hem','strap','spindrift'].map(name => load('wind-'+name+'.webp'))
  );
  const bg = plate(scene,mountain,0,0,0,1672,941);
  // The wind reference is two pixels narrower than the common stage.
  plate(scene,rock,220,640,12,1452,711);
  const uniforms = {
    seconds:{value:0}, lean:{value:new THREE.Vector2()}, cuff:{value:0}, hem:{value:0}
  };
  fabric(scene,body,830,110,30,uniforms,0);
  fabric(scene,flap,1156,348,41,uniforms,1);
  const ties = harness(scene,strap);
  const wake = new THREE.Vector3();
  const snow = powder(scene,cloud,wake);
  const hem = spring(16,21);
  const cuff = spring(13,18);
  const stance = spring(9,15);
  const status = {force:.16,hem:0,cuff:0,lean:0};

  function trailContact(x,y,power) {
    wake.set(x,y,power);
    return 0;
  }

  function update({dt,time,wind=.16,reduced=false,mobile=false,progress=2}) {
    dt = Math.min(dt,.055);
    const t = reduced ? 0 : time;
    const eddy = Math.sin(t*3.4) * .054 + Math.sin(t*6.9)*.032;
    const front = THREE.MathUtils.smoothstep(progress,2.12,2.72);
    const gust = ridgeGust(progress);
    // Fade out the route's headwind as the visitor takes control.
    const influence = 1 - THREE.MathUtils.smoothstep(Math.abs(wind-.16),0,.84);
    status.wind = THREE.MathUtils.clamp(wind-.91*gust*influence,-1,1);
    const force = THREE.MathUtils.clamp(status.wind+eddy,-1,1);
    const steps = Math.max(1,Math.ceil(dt*120));
    const step = dt/steps;
    for(let i=0;i<steps;i++) {
      status.force += (force-status.force)*(1-Math.exp(-step*32));
      const pressure = (status.force-.16)*(reduced ? .38 : 1);
      ties.advance(status.force,t,step);
      hem.advance(pressure,step);
      cuff.advance(hem.position,step);
      stance.advance(pressure,step);
    }
    uniforms.seconds.value = t;
    uniforms.lean.value.set(stance.position*5.6, .8*Math.sin(t*2.1)-1.4*Math.abs(stance.position));
    uniforms.hem.value = hem.position;
    uniforms.cuff.value = cuff.position;
    ties.draw(uniforms.lean.value,cuff.position);
    snow.update(dt,t,status.force,mobile,reduced,front);
    status.hem = hem.position;
    status.cuff = cuff.position;
    status.lean = stance.position;
  }
  update({dt:0,time:0});
  return {bg,update,status,trailContact,guideContact:snow.guideContact};
}

