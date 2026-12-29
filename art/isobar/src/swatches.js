import * as THREE from '../vendor/three.module.min.js';

// A section through the proposed laminate. One small render surface is reused
// across guide openings. Only the separation and inspection gestures need frames.
const model=`
  uniform float level;
  uniform float lift;
  uniform float rotation;
  varying vec2 st;
  varying vec3 point;
  void main(){
    st=uv;
    float u=uv.x, v=uv.y;
    float bend=11.*sin(u*6.3+.65*v+rotation)+4.*sin(9.3*u-.5*v)-4.*cos(2.1*v+3.3*u);
    float x=-48.+u*294.+v*95.+rotation*7.;
    float y=26.+level*65.+u*14.+v*47.+bend+lift;
    point=vec3(x,y,v*176.+level*1.5);
    gl_Position=vec4(x/175.-1.,y/124.-1.,.86-v*.15-level*.34,1.);
  }`;

const surface=`
  varying vec2 st;
  varying vec3 point;
  uniform float level;
  uniform float emphasis;
  float grain(vec2 p){
    vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  void main(){
    vec3 n=normalize(cross(dFdx(point),dFdy(point)));
    vec2 fiber=st*vec2(101.,57.);
    float grit=grain(floor(fiber*3.))-.5;
    vec2 wave=cos(fiber*6.283);
    float crossWeave=mix(wave.x,wave.y,mod(floor(fiber.x)+floor(fiber.y),2.));
    float grid=step(.89,fract(fiber.x*.075))+step(.89,fract(fiber.y*.075));
    float tricot=sin(4.1*fiber.y+1.25*sin(2.6*fiber.x));
    float light=clamp(.57+.49*dot(n,normalize(vec3(-.71,-.36,.38))),.07,1.);
    float glint=pow(max(.0,dot(n,normalize(vec3(-.2,-.88,.4)))),7.);
    vec3 color;
    if(level>1.5){
      color=vec3(.79,.064,.006)*(.44+.52*light+.15*crossWeave+.036*grid);
      color+=vec3(.25,.142,.091)*glint*(1.+.4*grit)+grit*.046;
    }else if(level>.5){
      color=vec3(.95,.91,.84)*(.36+.45*light+.04*grit+.15*glint);
    }else{
      color=vec3(.14,.129,.12)*(.4+.84*light+.22*tricot+.19*crossWeave+.28*grit);
    }
    float edge=min(st.y,1.-st.x);
    color*=mix(.73,1.,emphasis);
    color*=.78+.23*smoothstep(.0,.016,edge);
    color+=.092*(1.-smoothstep(0.,.008,edge));
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
  }`;

export function swatches(){
  let renderer,scene,camera,host,request;
  const layers=[];
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let selected=0,rotation=0,last=0;
  function create(){
    const canvas=document.createElement('canvas');
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
    if(!context)return false;
    renderer=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true});
    renderer.setSize(700,496,false);
    scene=new THREE.Scene();
    camera=new THREE.Camera();
    const geometry=new THREE.PlaneGeometry(1,1,100,32);
    for(let i=0;i<3;i++){
      const uniforms={
        level:{value:2-i},lift:{value:0},rotation:{value:0},emphasis:{value:1}
      };
      layers.push(uniforms);
      const sample=new THREE.Mesh(geometry,new THREE.ShaderMaterial({
        uniforms,vertexShader:model,fragmentShader:surface,side:THREE.DoubleSide
      }));
      sample.frustumCulled=false;
      scene.add(sample);
    }
    return true;
  }
  function frame(time){
    request=null;
    if(!host?.isConnected)return;
    const dt=Math.min(.05,(time-last)/1000);
    last=time;
    const speed=motion.matches?1:1-Math.exp(-dt*12);
    let settling=false;
    function approach(uniform,target){
      const delta=target-uniform.value;
      uniform.value+=delta*speed;
      if(Math.abs(delta)>.001)settling=true;
    }
    layers.forEach((layer,i)=>{
      const gap=i===selected?0:i<selected?9:-9;
      approach(layer.lift,gap);
      approach(layer.rotation,rotation);
      approach(layer.emphasis,i===selected?1:0);
    });
    renderer.render(scene,camera);
    if(settling)draw();
  }
  function draw(){
    if(!request)request=requestAnimationFrame(frame);
  }
  function select(index){
    selected=index;
    draw();
  }
  function attach(target){
    if(!renderer&&!create()){target.hidden=true;return;}
    host=target;
    host.append(renderer.domElement);
    rotation=selected=0;
    host.onpointermove=event=>{
      if(motion.matches)return;
      const rect=target.getBoundingClientRect();
      rotation=((event.clientX-rect.left)/rect.width-.5)*1.65;
      draw();
    };
    host.onpointerleave=()=>{rotation=0;draw();};
    draw();
  }
  function detach(){
    if(request)cancelAnimationFrame(request);
    request=null;
    host=null;
    renderer?.domElement.remove();
  }
  return {attach,select,detach};
}
