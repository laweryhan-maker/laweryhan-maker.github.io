import * as THREE from '../vendor/three.module.min.js';
import {makeCrown,lenses} from './water.js';
import {randomSequence,ridgeGust,streaks} from './weather.js';

const ridge=[[0,880],[105,806],[245,726],[375,670],[518,610],[633,574],
  [730,543],[839,520],[941,477],[1028,450],[1160,397],[1300,352],[1450,311],[1672,228]];
const seam=[...ridge.slice(0,9),[1015,466],[1134,464],[1210,467],[1376,487],[1672,282]];
function profile(points,x) {
  const i=points.findIndex(p=>p[0]>x);
  if(i<1) return i===0?points[0][1]:points.at(-1)[1];
  const [x0,y0]=points[i-1], [x1,y1]=points[i];
  return y0+(y1-y0)*(x-x0)/(x1-x0);
}
const edge=x=>profile(ridge,x);
const joint=x=>profile(seam,x);
const clamp=THREE.MathUtils.clamp;
function hit(x,y){
  return x>=0&&x<=1672&&y<=941&&y>=edge(x)-10;
}

function buildShell(scene,map) {
  // Concentrate samples around the taped seam, then follow the curved sleeve.
  const geo = new THREE.PlaneGeometry(1672,941,232,104);
  const {position,uv}=geo.attributes;
  const slope=[];
  for(let i=0;i<position.count;i++){
    const x=uv.getX(i)*1672;
    const t=1-uv.getY(i);
    const distance=t<.3?260*(t/.3-1):Math.pow((t-.3)/.7,1.52)*(974-joint(x));
    const y=joint(x)+distance;
    const bulge=34*Math.exp(-((x+.53*y-1314)**2)/135000);
    const tape=4*Math.exp(-(distance**2)/45);
    const fold=6*Math.sin(.016*x+.011*y)+3*Math.cos(.032*x+.018*y);
    const z=32+bulge+fold+tape;
    position.setXYZ(i,x,941-y,z);
    uv.setY(i,1-y/941);
    slope.push(distance);
  }
  geo.setAttribute('seam',new THREE.Float32BufferAttribute(slope,1));
  geo.computeVertexNormals();
  const uniforms={
    cloth:{value:map}, clock:{value:0},wet:{value:0},viewShift:{value:new THREE.Vector2()},
    impact:{value:new THREE.Vector3(0,0,2)}
  };
  const shell=new THREE.Mesh(geo,new THREE.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute float seam;
      varying vec2 st;
      varying vec3 n;
      varying float d;
      varying float twitch;
      uniform float clock;
      uniform vec3 impact;
      uniform vec2 viewShift;
      void main(){
        st=uv;n=normal;d=seam;
        vec3 p=position;
        float r=distance(p.xy,impact.xy);
        twitch=exp(-.015*r-impact.z*8.)*sin(r*.24-impact.z*42.);
        p.xy+=viewShift*max(0.,p.z-28.)*.084;
        p.y+=.76*sin(clock*1.7+st.x*4.)-2.1*twitch;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      varying vec3 n;
      varying float d;
      varying float twitch;
      uniform sampler2D cloth;
      uniform float wet;
      uniform float clock;
      uniform vec2 viewShift;
      void main(){
        vec4 fabric=texture2D(cloth,st);
        if(fabric.a<.006)discard;
        vec2 threads=mat2(.95,.31,-.31,.95)*(st*vec2(1672.,941.));
        vec2 weave=sin(threads*vec2(1.96,2.14));
        vec3 normal=normalize(n+vec3(weave*.038,0.));
        vec3 halfway=normalize(vec3(-.23,.31,1.)+vec3(viewShift*.18,0.));
        float grain=dot(weave,vec2(.026,.022));
        float spec=pow(max(dot(normal,halfway),0.),58.);
        float tape=exp(-abs(d)*.24);
        float dark=1.-wet*.125+grain+.095*twitch;
        float glint=spec*(.018+wet*.064)+tape*max(.0,normal.y)*.2;
        gl_FragColor=vec4(fabric.rgb*dark+vec3(.97,.85,.72)*glint,fabric.a);
        #include <colorspace_fragment>
      }`
  }));
  shell.renderOrder=2;
  scene.add(shell);
  return uniforms;
}

export async function createRain({scene,load}) {
  const [valley,cloth,peaks]=await Promise.all(['valley','shell','ridge'].map(name=>load('rain-'+name+'.webp')));
  const bg=new THREE.Mesh(new THREE.PlaneGeometry(1672,941),new THREE.MeshBasicMaterial({map:valley}));
  bg.position.set(836,470.5,0);
  scene.add(bg);
  const shell=buildShell(scene,cloth);
  const rng=randomSequence(2840);
  const mist=streaks(scene,1800,1);
  const shower=streaks(scene,650,7);
  const trails=streaks(scene,320,3);
  const glass=lenses(scene,cloth,peaks,820);
  const drops=[];
  const sparks=[];
  const glints=[];
  const guideRandom=randomSequence(3600);
  const splashes=Array.from({length:6},()=>({age:1,draw:makeCrown(scene)}));
  const rain=Array.from({length:2350},()=>({
    x:rng()*1780-54,y:rng()*1590-620,speed:650+1100*rng(),size:rng()**3
  }));
  let intensity=0,held=false,nextHit=1.75,nextGather=1,lead=null,charge=0;
  let incoming=985;
  let lastSpot=0,mergeCount=0,hitCount=0,rollCount=0;
  let lastContact=null;
  let nextGlint=0;
  let clock=0;
  const status={gestureHit:null,lens:{}};
  function bead(x,y,r,hero=false) {
    const drop={x,y,r,hero,age:0,seed:rng()*6.28,speed:0,jitter:0,delay:0,trapped:false,trail:[]};
    drops.push(drop);
    if(hero)lead=drop;
    return drop;
  }
  for(let i=0;i<146;i++){
    const x=180+1300*rng(), y=edge(x)+8+rng()*335;
    if(y<920&&Math.hypot(x-918,y-607)>104)bead(x,y,1.3+9*rng()**3);
  }
  bead(810,703,23);
  bead(1146,570,20);
  bead(1522,320,29);
  bead(919,606,65,true);

  function impact(x,y,size,contact=edge) {
    const slot=splashes[lastSpot++%splashes.length];
    Object.assign(slot,{x,y,size,age:0,seed:rng()*6});
    shell.impact.value.set(x,941-y,0);
    hitCount++;
    for(let n=0;n<Math.round(size*.54);n++){
      const scale=Math.sqrt(size/43);
      const vx=(rng()-.52)*754*scale, vy=-(150+595*rng())*scale;
      sparks.push({x,y,vx,vy,r:1.3+6*rng()**3,age:0,contact});
    }
    const pin=bead(x,y+4,3+size*.15);
    pin.delay=.17+.48*rng();
    pin.trapped=true;
  }

  // Tiny impacts on the taped joint share the optical and spray passes.
  // Keep their mass and timing out of the lead bead and the audio counters.
  function guideContact(x,y,power){
    if(power<.23||clock<nextGlint||x<0||x>1672||Math.abs(y-joint(x))>48)return;
    const size=9+7*power;
    glints.push({x,y:Math.max(joint(x)+3,y),age:-.076,size,seed:guideRandom()*6.28});
    nextGlint=clock+.26+.076*guideRandom();
  }

  function seamRain(dt,slope){
    for(let i=glints.length-1;i>=0;i--){
      const drop=glints[i];
      const {x,y,size,seed}=drop;
      drop.age+=dt;
      const t=drop.age;
      if(t<0){
        const fall=-t*1170;
        glass.add(x+slope*fall,y-fall,2.7,4.9,-Math.atan(slope),0,.86,seed);
        shower.add(x+slope*(fall+11),y-fall-11,-slope*24,24,1.7,.52);
        continue;
      }
      if(t<dt){
        const crown=splashes.find(slot=>slot.age>=.32);
        if(crown)Object.assign(crown,{x,y,size,age:0,seed});
        for(let n=0;n<4;n++){
          const vx=(guideRandom()-.55)*229;
          const vy=-142-guideRandom()*151;
          sparks.push({x,y,vx,vy,r:1.2+guideRandom()*1.9,age:0,contact:joint});
        }
      }
      // The cap briefly catches in the weave, then slips down the slope.
      const slide=66*Math.max(0,t-.09)**2;
      const r=.29*size;
      const opacity=1-THREE.MathUtils.smoothstep(t,.36,.69);
      glass.add(x-.61*slide,y+slide,r,r*.74,.31,1,opacity,seed);
      if(t>=.69)glints.splice(i,1);
    }
  }

  // Sweep loose beads downslope and excite the fabric once per short
  // section of seam. A stationary ring never pumps new water into the mesh.
  function trailContact(x,y,power) {
    if(x<0||x>1672||y>941||y<edge(x)-20||power<=0)return 0;
    y=Math.max(y,edge(x)+5);
    if(lastContact&&clock-lastContact.time<.24){
      const distance=Math.hypot(x-lastContact.x,y-lastContact.y);
      if(distance<35||clock-lastContact.time<.075)return 0;
    }
    lastContact={x,y,time:clock};
    const reach=39+power*23;
    for(const drop of drops){
      const distance=Math.hypot(x-drop.x,y-drop.y);
      const weight=Math.max(0,1-distance/(reach+drop.r))*power;
      if(!weight)continue;
      drop.jitter=Math.max(drop.jitter,.17*weight);
      if(drop.hero)continue;
      drop.delay=0;
      drop.speed=Math.max(drop.speed,78*weight);
    }
    impact(x,y,14+power*15);
    return 0;
  }

  function merge(lock) {
    // Use the visible contact patch during the macro move. The underlying
    // bead keeps its resting position for the return down the trail.
    const lens=status.lens;
    const cap=lock?{x:lens.x,y:lens.y,r:lens.radius}:null;
    for(let i=drops.length-1;i>=0;i--){
      const a=drops[i];
      if(a.r<1.1)continue;
      const first=cap&&a===lead?cap:a;
      for(let j=i-1;j>=0;j--){
        const b=drops[j];
        const second=cap&&b===lead?cap:b;
        const range=.91*(first.r+second.r);
        const dx=first.x-second.x,dy=first.y-second.y;
        if(Math.abs(dx)>range||Math.abs(dy)>range)continue;
        if(dx*dx+(dy*1.44)**2>range**2)continue;
        const large=first.r>second.r?a:b, small=large===a?b:a;
        const mass=small.r**3/(large.r**3+small.r**3);
        large.x+=(small.x-large.x)*mass;
        large.y+=(small.y-large.y)*mass;
        large.r=Math.min(89,Math.cbrt(small.r**3+large.r**3));
        large.jitter=Math.max(large.jitter,.13*Math.sqrt(mass));
        if(small===lead){lead=large;large.hero=true;}
        drops.splice(large===a?j:i,1);
        mergeCount++;
        break;
      }
    }
  }
  function surface(dt,time,px,py,lock) {
    // If an earlier press sent the lens off the shoulder, let that bead
    // finish its run while a new cap grows at the camera's focal point.
    if(lock>0&&lead.speed>0&&Math.hypot(lead.x-920,lead.y-585)>105){
      lead.hero=false;
      bead(920,599,14,true);
      charge=0;
    }
    for(let i=drops.length-1;i>=0;i--){
      const d=drops[i];
      d.age+=dt;
      const delay=d.delay>0;
      d.delay-=dt;
      const dist=d.y-joint(d.x);
      if(dist>-8&&dist<5&&!d.trapped&&d.speed>0){
        d.trapped=true;
        d.delay=.26;
        d.speed*=.11;
      }
      const pinned=d.hero&&lock>0;
      if(d.hero&&d.speed===0){
        d.r=Math.min(78,d.r+intensity*dt*7.8);
        if(!pinned&&charge>1.36){d.speed=17;rollCount++;charge=0;}
      }
      if(!d.hero&&d.speed===0&&!delay&&(d.trapped||d.r>10+17*(1-intensity))&&d.age>.61) d.speed=8;
      if(d.speed>0&&!delay&&!pinned){
        const acceleration=52+d.r*1.5+intensity*79;
        d.speed=Math.min(225,d.speed+dt*acceleration);
        const bias=.42+.26*Math.sin(.014*d.x+.011*d.y)+.075*Math.sin(.09*d.y+d.seed);
        d.x-=d.speed*dt*bias;
        d.y+=d.speed*dt*(.85+.13*Math.sin(.016*d.x));
        if(d.r>10){
          const tail=d.trail.at(-1);
          if(!tail||d.y-tail.y>7)d.trail.push({x:d.x,y:d.y,age:0});
        }
      }else if(delay)d.x-=dt*17;
      if(d.y>1030||d.x<-30||(!d.hero&&d.age>12&&d.r<6)){
        if(d===lead)lead=null;
        drops.splice(i,1);
        continue;
      }
      for(const item of d.trail){
        item.age+=dt;
        trails.add(item.x,item.y,-7,16,Math.min(13,d.r*.36),.29*(1-item.age/.94));
      }
      while(d.trail.length&&d.trail[0].age>.94)d.trail.shift();
      d.jitter*=Math.exp(-6*dt);
      const angle=.32+.06*Math.sin(d.seed)+.18*d.speed/220;
      const wobble=d.jitter*Math.sin(time*28+d.seed);
      const focus=d===lead?lock:0;
      const size=d.r+(69-d.r)*focus;
      const radius=size*(1+wobble);
      const height=size*(.645+.085*Math.sin(d.seed)-wobble+.13*d.speed/225);
      const x=THREE.MathUtils.lerp(d.x+px*2,920,focus);
      const y=THREE.MathUtils.lerp(d.y+py*1.45-.62*Math.sin(time*1.7+d.x/416),585,focus);
      if(d===lead)Object.assign(status.lens,{x,y,radius,height,angle});
      glass.add(x,y,radius,height,angle,1,.99,d.seed);
    }
    if(drops.length>340){
      const excess=drops.filter(d=>!d.hero&&d.r<9).slice(0,drops.length-300);
      for(const drop of excess)drops.splice(drops.indexOf(drop),1);
    }
    if(!lead){
      lead=bead(920,599,14,true);
      charge=0;
    }
    if(lead.r<63&&lead.speed===0)lead.r+=dt*(63-lead.r)*1.48;
    merge(lock);
    trails.flush();
  }

  function update({dt,time,px,py,press,mobile,reduced,rainPoint,progress=1,viewport={x:0,w:1672}}){
    clock=time;
    const gust=progress>1?ridgeGust(progress):0;
    const slope=.241+gust*.86;
    const lock=THREE.MathUtils.smoothstep(progress,1.02,1.25)*(1-THREE.MathUtils.smoothstep(progress,1.65,1.98));
    if(press&&!held){
      // Project the pointer down onto the taped joint. Keep an entire crown
      // visible for edge presses and for the keyboard's default landing point.
      const margin=Math.min(52,viewport.w*.09);
      const x=clamp(rainPoint?.x??985,viewport.x+margin,viewport.x+viewport.w-margin);
      const y=joint(x);
      status.gestureHit={x,y};
      impact(x,y,51,joint);
      nextHit=.17;
      incoming=855+rng()*325;
      intensity=Math.max(.26,intensity);
      nextGather=.05;
    }
    held=press;
    intensity+=(Number(press)-intensity)*(1-Math.exp(-(press?4.7:1.43)*dt));
    if(press)charge+=dt;
    else if(charge>.36)charge+=dt*.8;
    else charge=Math.max(charge-dt*.4,0);
    nextHit-=dt;
    if(nextHit<=0){
      const x=incoming;
      incoming=hitCount%3===1 ? 982+rng()*44 : 555+rng()*730;
      const y=edge(x)+5;
      impact(x,y,hitCount%3===0?52:20+27*rng());
      nextHit=(.45+.99*rng())/(1+6*intensity);
    }
    nextGather-=dt;
    if(intensity>.1&&nextGather<0){
      const x=880+rng()*146;
      const d=bead(x,joint(x)+9,10+rng()*13);
      d.speed=64;
      nextGather=.28;
    }
    if(nextHit<.26){
      const distance=nextHit*1650;
      const x=incoming+slope*distance, y=edge(incoming)-distance;
      glass.add(x,y,4.8,8.2,-Math.atan(slope),0,.96,1.4);
      shower.add(x+slope*20,y-20,-slope*42,42,3.6,.58);
    }
    shell.clock.value=time;
    shell.wet.value=intensity;
    shell.viewShift.value.set(px,py);
    shell.impact.value.z+=dt;
    seamRain(dt,slope);
    for(const splash of splashes){
      splash.age+=dt;
      splash.draw(splash.x,splash.y,splash.age/.32,splash.size,splash.seed,glass);
    }
    for(let i=sparks.length-1;i>=0;i--){
      const p=sparks[i];
      p.age+=dt;
      p.vy+=1770*dt;
      p.vx-=gust*650*dt;
      p.x+=p.vx*dt;
      p.y+=p.vy*dt;
      if(p.vy>0&&p.y>p.contact(p.x)){
        if(p.r>3.9&&drops.length<245)bead(p.x,p.y+3,p.r);
        sparks.splice(i,1);
      }else glass.add(p.x,p.y,p.r,p.r*1.03,.24,0,.94,i);
    }
    surface(dt,time,px,py,lock);
    glass.flush(px,py);
    const count=(mobile? .67:1)*(reduced?.36:1)*(1120+intensity*1220);
    for(let i=0;i<count;i++){
      const p=rain[i];
      const travel=p.speed*dt*(reduced?.48:1);
      p.y+=travel;
      p.x-=travel*slope;
      if(p.y>970)p.y-=1570;
      if(p.x<0)p.x+=1790;
      const length=p.speed*(.013+.022*p.size);
      const near=i%4===0;
      const fade=clamp((p.x+135)/998,.05,1);
      const layer=near?shower:mist;
      layer.add(p.x,p.y,-slope*length,length,1.12+p.size*(near?2.15:.89),
        fade*(.22+.42*p.size)*(near?.71:1));
    }
    mist.flush();
    shower.flush();
    Object.assign(status,{intensity,hitCount,mergeCount,rollCount,drops:drops.length,lead:[lead.x,lead.y,lead.r]});
  }
  return {bg,update,status,hit,joint,trailContact,guideContact};
}
