import * as THREE from '../vendor/three.module.min.js';
import {snowfall} from './weather.js';

const episodes = [
  () => import('./home.js').then(m=>m.createHome),
  () => import('./rain.js').then(m=>m.createRain),
  () => import('./wind.js').then(m=>m.createWind),
  () => import('./snow.js').then(m=>m.createSnow),
  () => import('./summit.js').then(m=>m.createSummit)
];
export const clamp=(n,lo=0,hi=1)=>Math.max(lo,Math.min(n,hi));
export const ease=x=>x*x*(3-2*x);
export const mobile=()=>innerWidth/innerHeight<=1.1;
const loader=new THREE.TextureLoader();

async function load(name){
  const texture=await loader.loadAsync('./assets/'+name);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}

export function layout(index) {
  const ratio=innerWidth/innerHeight;
  if(index===4){
    const w=Math.min(1672,941*ratio),h=Math.max(770,Math.min(941,w/ratio));
    const view={x:(1672-w)/2,y:(941-h)*.45,w,h};
    return {view,background:{...view}};
  }
  if(!mobile()){
    const h=clamp(1672/ratio,index===2?905:index===0?854:788,941), w=clamp(h*ratio,1310,1672);
    const x=(1672-w)*[.06,.13,.67,.06][index];
    const y=(941-h)*[.5,.28,.58,.55][index];
    return {view:{x,y,w,h},background:{x,y,w,h}};
  }
  // Portrait uses a separate optical centre for the landscape and garment.
  const height=clamp([625,720,958,670][index]/ratio,[1350,1180,1260,1450][index],[1352,1630,2140,1450][index]);
  const width=height*ratio;
  const center=clamp([852,749,1136,935][index],width/2,Math.max(width/2,[1280,1670,1670,1250][index]-width/2));
  const bottom=index===2?941+clamp((height-1040)*.38,0,380):941;
  const view={x:center-width/2,y:bottom-height,w:width,h:height};
  const bw=clamp(width*[1.14,1.03,.58,1.54][index],450,1400);
  const background={x:[0,0,Math.max(0,460-bw*.5),0][index],y:0,w:bw,h:[941,841,941,941][index]};
  if(index===3)Object.assign(background,{x:Math.max(0,220-(width-670)*.27),y:195,w:Math.max(620,width*.67),h:746});
  return {view,background};
}
function mapView(a,b,original) {
  return {
    x:b.x+(original.x-a.x)*b.w/a.w, y:b.y+(original.y-a.y)*b.h/a.h,
    w:original.w*b.w/a.w, h:original.h*b.h/a.h
  };
}
function homeFraming(part,ascent,push){
  // Anchor the lens on the end of the projected ridge. Its screen position
  // stays fixed while the climber drags, including after a portrait resize.
  const ground=part.layout.background;
  const endpoint=mobile()?[548,574]:[720,527];
  const u=clamp((endpoint[0]-ground.x)/ground.w);
  const v=clamp((endpoint[1]-ground.y)/ground.h);
  const scale=1+.14*ease(ascent)+1.35*push;
  return zoom(part.layout.view,scale,u,v);
}
function zoom(rect,factor,x,y){
  const w=rect.w/factor,h=rect.h/factor;
  return {x:rect.x+(rect.w-w)*x,y:rect.y+(rect.h-h)*y,w,h};
}

// Place a point from a photographic layer at a given screen coordinate,
// never travelling beyond the photographed area.
function framePoint(rect,scale,x,y,u,v){
  const w=rect.w/scale,h=rect.h/scale;
  return {x:clamp(x-w*u,rect.x,rect.x+rect.w-w),
          y:clamp(y-h*v,rect.y,rect.y+rect.h-h),w,h};
}

// The camera rail is positional. Physics may keep running when the user
// stops, but neither elapsed time nor a replacement droplet moves the lens.
export const ramp=(a,b,t)=>ease(clamp((t-a)/(b-a)));
function frameLeg(i,a,b,t,uniforms,reduced){
  const start=a.layout.view, finish=b.layout.view;
  const small=mobile();
  const push=ramp(.06,.72,t), pull=1-ramp(.30,1,t);
  if(reduced)return [start,finish];
  if(i===0){
    return [homeFraming(a,clamp(t*2),push*.88),
      zoom(finish,1+1.18*pull,small?.67:.31,.64)];
  }
  if(i===1){
    const close=ramp(.105,.505,t);
    const u=THREE.MathUtils.lerp((920-start.x)/start.w,.50,close);
    const release=ramp(.34,.55,t);
    const v=THREE.MathUtils.lerp((585-start.y)/start.h,.67-.13*release,close);
    const outgoing=framePoint(start,1+(small?2.35:3.35)*close,920,585,u,v);
    const bg=b.layout.background;
    const x=(small?bg.x+.125*bg.w:345)-bg.x, y=428-bg.y;
    const px=x/bg.w,py=y/bg.h;
    const incoming=framePoint(finish,1+(small?3.6:2.8)*pull,finish.x+px*finish.w,finish.y+py*finish.h,
      THREE.MathUtils.lerp(px,.5,pull),THREE.MathUtils.lerp(py,.5,pull));
    uniforms.focus.value.set((920-outgoing.x)/outgoing.w,1-(585-outgoing.y)/outgoing.h);
    return [outgoing,incoming];
  }
  if(i===2){
    // Align the two hoods and pan into the spindrift at the collar.
    const hood=framePoint(start,1+push*(small?1.58:2.98),1082,221,small?.54:.66,small?.46:.32);
    return [hood,zoom(finish,1+.58*pull,small?.67:.74,.32)];
  }
  // Pass the snow-covered shoulder and open out from the crest.
  const bg=a.layout.background;
  const x=(379-bg.x)/bg.w,y=(642-bg.y)/bg.h;
  const near=framePoint(start,1+push*1.58,start.x+x*start.w,start.y+y*start.h,
    THREE.MathUtils.lerp(x,.42,push),THREE.MathUtils.lerp(y,.55,push));
  const far=zoom(finish,1+1.46*(1-ramp(.22,1,t)),.5,.47);
  return [near,far];
}
function setCamera(part,view){
  const camera=part.camera;
  Object.assign(camera,{left:view.x,right:view.x+view.w,top:941-view.y,bottom:941-view.y-view.h});
  camera.updateProjectionMatrix();
  part.view=view;
  const bg=part.layout.background;
  part.route=mapView(part.layout.view,bg,view);
  if(part.index===2)part.route=view;
}

// Offscreen targets are used only during a climb. At rest draw the single live scene
// straight to the canvas. Map both cameras to a common ridge, bead or hood.
function compose(){
  const uniforms={first:{value:null},second:{value:null},positionAlong:{value:0},
    stage:{value:0},aspect:{value:1},focus:{value:new THREE.Vector2()},
    transition:{value:new THREE.Vector2()},
    time:{value:0}};
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec2 at;
      void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 at;
      uniform sampler2D first, second;
      uniform float positionAlong, stage, aspect;
      uniform vec2 focus, transition;
      uniform float time;
      float field(vec2 p){
        vec3 h=fract(p.xyx*vec3(.1137,.1228,.0941));
        h+=dot(h,h.yzx+35.5);
        return fract((h.x+h.y)*h.z);
      }
      float mist(vec2 p){
        vec2 k=floor(p), q=fract(p);
        q=q*q*(3.-2.*q);
        return mix(mix(field(k),field(k+vec2(1,0)),q.x),
          mix(field(k+vec2(0,1)),field(k+1.),q.x),q.y);
      }
      void main(){
        float t=positionAlong;
        vec2 air=vec2(at.x*aspect,at.y-.25*at.x);
        air+=vec2(-.045,.006)*time;
        float cloud=mist(air*vec2(4.,8.))*.56+mist(air*vec2(9.,21.))*.32+mist(air*59.)*.12;
        float edge=0.;
        float haze=.34;
        float distortion=0.;
        if(stage<.5){
          edge=.5+.29*(at.y-.5-.56*(at.x-.5));
        }else if(stage<1.5){
          vec2 d=(at-focus)*vec2(aspect,1.26);
          float radius=length(d);
          float iris=.064+.98*smoothstep(.33,.71,t)*length(vec2(aspect,1.));
          edge=.38+radius*.31;
          float bead=smoothstep(.21,.37,t);
          float bend=1.-smoothstep(.32,.67,t);
          distortion=.115*bead*bend*(1.-smoothstep(.0,.6,radius));
          edge=mix(.54,t+(radius-iris)*.38,bead);
          haze=.17;
        }else if(stage<2.5){
          edge=.402+.265*(at.x-.5)+.074*(at.y-.5);
          haze=.48;
        }else{
          edge=.5+.25*(at.x-.5)+.12*(at.y-.5);
          haze=.56;
        }
        float mistEdge=edge+.084*(cloud-.5);
        bool squall=stage>1.5&&stage<2.5;
        float feather=squall?.044:.101;
        float blend=smoothstep(mistEdge-feather,mistEdge+feather,t);
        float veil=1.-smoothstep(0.,squall?.175:.22,abs(t-mistEdge));
        if(stage>.5&&stage<1.5){
          blend*=smoothstep(.245,.38,t);
          blend=mix(blend,1.,smoothstep(.62,.75,t));
          veil*=smoothstep(.27,.42,t)*(1.-smoothstep(.56,.75,t));
        }
        // Each marked viewpoint resolves to one fully lit scene. The
        // overlap lives strictly between the two outer camera stops.
        blend=mix(blend*transition.x,1.,transition.y);
        float passage=transition.x*(1.-transition.y);
        vec2 lens=at-(at-focus)*distortion*passage;
        vec3 a=texture2D(first,lens).rgb;
        vec3 b=texture2D(second,lens).rgb;
        vec3 c=mix(a,b,blend);
        float powder=veil*haze*(.63+.6*cloud);
        if(squall){
          // Wind drives a dense ribbon across the two silhouettes. While
          // both masks overlap, foreground spindrift occludes the old arm.
          float ribbon=1.-smoothstep(.008,.09,abs(t-mistEdge));
          float streaks=mist(air*vec2(7.,116.)-time*vec2(.38,.03));
          powder=max(powder,ribbon*(.65+.20*cloud+.12*streaks));
        }
        c=mix(c,vec3(.84,.766,.71),powder*passage);
        c+=(field(gl_FragCoord.xy)-.5)*veil*.021*passage;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }));
  return {plane,uniforms,camera:new THREE.Camera()};
}

export function createClimb(canvas,context) {
  const renderer=new THREE.WebGLRenderer({canvas,context,alpha:false,antialias:false});
  renderer.setClearColor(0xeadcd3);
  const chapters=[],pending=[];
  const composite=compose();
  const targets=[];
  let lastBlend=0;
  const textures=new Map();
  const size=new THREE.Vector2();
  const targetSize=new THREE.Vector2();
  function resizePart(part){
    const {view,background}=part.layout=layout(part.index);
    const sx=view.w/background.w,sy=view.h/background.h;
    part.bg.scale.set(sx,sy,1);
    part.bg.position.x=view.x+sx*(836-background.x);
    part.bg.position.y=941-view.y-sy*(470.5-background.y);
    setCamera(part,view);
  }
  function resize(){
    const limit=mobile()?2:1.65;
    const dpr=Math.min(limit,devicePixelRatio,Math.sqrt(3960000/(innerWidth*innerHeight)));
    renderer.setPixelRatio(dpr);
    renderer.setSize(innerWidth,innerHeight,false);
    renderer.getDrawingBufferSize(size);
    // Two scenes are alive during travel. Limit their combined fill cost on
    // high-DPI panels, then return to the native single-scene buffer at rest.
    const budget=mobile()?1370000:2100000;
    const scale=Math.min(1,Math.sqrt(budget/(size.x*size.y)));
    targetSize.copy(size).multiplyScalar(scale).round();
    for(const target of targets)target.setSize(targetSize.x,targetSize.y);
    chapters.forEach(resizePart);
  }
  resize();
  async function init(index){
    const scene=new THREE.Scene();
    const camera=new THREE.OrthographicCamera(0,1672,941,0,1,1500);
    camera.position.z=600;
    const factory=await episodes[index]();
    const maps=[];
    const part=await factory({scene,load:async file=>{
      if(!textures.has(file))textures.set(file,load(file));
      const map=await textures.get(file);
      maps.push(map);
      return map;
    },mobile:mobile()});
    Object.assign(part,{scene,camera,index,time:index===3?2.83:0});
    if(index===0||index===3)part.flakes=snowfall(scene,index);
    resizePart(part);
    if(index>0){
      for(const map of maps)renderer.initTexture(map);
      await renderer.compileAsync(scene,camera);
    }
    chapters[index]=part;
  }
  function prepare(i) {
    if(!pending[i])pending[i]=init(i);
    return pending[i];
  }
  function updatePart(i,values){
    const part=chapters[i];
    part.time+=values.dt;
    const input={...values,time:part.time,mobile:mobile(),viewport:part.layout.view};
    part.update(input);
    part.flakes?.(input);
  }
  function renderPart(part,view,target){
    setCamera(part,view);
    renderer.setRenderTarget(target);
    renderer.render(part.scene,part.camera);
  }
  function draw(values) {
    const p=values.progress, i=Math.floor(p), t=p-i;
    const a=chapters[i];
    if(!t){
      updatePart(i,values);
      const framing=i===0&&!values.reduced?homeFraming(a,values.ascent,0):a.layout.view;
      renderPart(a,framing,null);
      if(targets.length&&values.time-lastBlend>4){
        targets.forEach(target=>target.dispose());
        targets.length=0;
        composite.uniforms.first.value=composite.uniforms.second.value=null;
      }
      return;
    }
    const b=chapters[i+1];
    const enter=i===1?.34:.32;
    const exit=i===1?.66:.675;
    if(t<exit)updatePart(i,values);
    if(t>enter)updatePart(i+1,values);
    const u=composite.uniforms;
    const [va,vb]=frameLeg(i,a,b,t,u,values.reduced);
    u.time.value=values.time;
    // Keep the full-resolution single-pass path on both ends of a leg.
    // A pause just beyond a waymark should cost no more than a pause at it.
    if(t<=enter||t>=exit){
      setCamera(a,va);
      setCamera(b,vb);
      const live=t<.5?a:b;
      renderer.setRenderTarget(null);
      renderer.render(live.scene,live.camera);
      return;
    }
    lastBlend=values.time;
    if(!targets.length){
      for(let j=0;j<2;j++){
        const target=new THREE.WebGLRenderTarget(targetSize.x,targetSize.y);
        target.texture.colorSpace=THREE.SRGBColorSpace;
        targets.push(target);
      }
    }
    u.transition.value.set(ramp(enter,enter+.085,t),ramp(exit-.095,exit,t));
    renderPart(a,va,targets[0]);
    renderPart(b,vb,targets[1]);
    u.first.value=targets[0].texture;
    u.second.value=targets[1].texture;
    u.stage.value=i;
    u.positionAlong.value=values.reduced?clamp((t-.4)*5):t;
    u.aspect.value=innerWidth/innerHeight;
    renderer.setRenderTarget(null);
    renderer.render(composite.plane,composite.camera);
  }
  return {resize,prepare,chapters,draw,renderer};
}

