import * as THREE from '../vendor/three.module.min.js';

export function randomSequence(seed) {
  return () => {
    seed = (1664525*seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// The same headwind catches rain, the climber's shell and the first snow.
// Sample by height so retracing the route restores the same weather.
export function ridgeGust(progress) {
  const t = progress - Math.floor(progress);
  return THREE.MathUtils.smoothstep(t, .02, .49) * (1 - THREE.MathUtils.smoothstep(t, .53, .98));
}

// Stretched, depth-weighted precipitation. Snow and rain share one draw per layer.
export function streaks(scene,capacity,order) {
  const geometry = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry());
  const segment = new THREE.InstancedBufferAttribute(new Float32Array(capacity*4),4);
  const weight = new THREE.InstancedBufferAttribute(new Float32Array(capacity*2),2);
  geometry.setAttribute('segment',segment);
  geometry.setAttribute('weight',weight);
  const mesh=new THREE.Mesh(geometry,new THREE.ShaderMaterial({
    vertexShader:`
      attribute vec4 segment;
      attribute vec2 weight;
      varying vec2 v;
      varying float opacity;
      void main() {
        v=position.xy*2.;
        vec2 direction=normalize(segment.zw);
        vec2 side=vec2(-direction.y,direction.x);
        vec2 pixel=segment.xy+side*weight.x*v.x+segment.zw*position.y;
        opacity=weight.y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pixel.x,941.-pixel.y,106.,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      varying float opacity;
      void main() {
        float a=opacity*exp(-3.5*v.x*v.x)*(1.-v.y*v.y);
        gl_FragColor=vec4(1.,.961,.917,a);
        #include <colorspace_fragment>
      }`,
    transparent:true,depthWrite:false,depthTest:false
  }));
  mesh.renderOrder=order;
  mesh.frustumCulled=false;
  scene.add(mesh);
  let i=0;
  return {
    add(x,y,dx,dy,w,a){
      if (i>=capacity) return;
      segment.setXYZW(i,x,y,dx,dy);
      weight.setXY(i,w,a);
      i++;
    },
    flush(){
      geometry.instanceCount=i;
      segment.needsUpdate=weight.needsUpdate=true;
      i=0;
    }
  };
}

export function snowfall(scene,index){
  const rand=randomSequence(index+501);
  const count=index===0?240:1080;
  const layer=streaks(scene,count,30);
  const flakes=Array.from({length:count},()=>({
    x:rand()*1800,y:rand()*1700-695,d:rand()**4,phase:rand()*6.28
  }));
  return function({dt,time,reduced,mobile,progress=index}) {
    const len=mobile?count*.62:count;
    const speed=(index===0?.66:1)*(reduced?.18:1);
    const calm=index===3?THREE.MathUtils.smoothstep(progress,3,3.78):0;
    const front=index===3&&progress<3?ridgeGust(progress):0;
    const crosswind=speed*(1+1.5*front-.94*calm);
    const fall=speed*(1-.38*front-.26*calm);
    const opacity=(1-calm)*(1-.22*front);
    for(let i=0;i<len;i++){
      const flake=flakes[i],d=flake.d;
      const dx=-(120+d*574+Math.sin(time+flake.phase)*82)*crosswind;
      const dy=(75+d*390+48*Math.sin(time*.61+flake.phase))*fall;
      flake.x+=dx*dt;
      flake.y+=dy*dt;
      if(flake.x<-60)flake.x+=1800;
      if(flake.y>1005)flake.y-=1700;
      const blur=.026+.047*d*d;
      if(opacity>0)layer.add(flake.x,flake.y,dx*blur,dy*blur,1.17+8*d**3,(.23+.24*d)*opacity);
    }
    layer.flush();
  };
}
