import * as THREE from '../vendor/three.module.min.js';

// Ellipsoidal caps in the local tangent frame. Reconstruct the normals per fragment
// so even the sub-pixel droplets can share a single instanced draw call.
const capVertex = `
attribute vec4 bead;
attribute vec4 lens;
varying vec2 local;
varying vec4 info;
varying vec2 center;
varying float macro;
void main(){
  local = position.xy * 2.8;
  info = lens;
  macro=smoothstep(25.,61.,bead.z);
  center = bead.xy;
  float c=cos(lens.x), s=sin(lens.x);
  vec2 delta = mat2(c,s,-s,c) * (local * bead.zw);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(bead.xy+delta,95.,1.);
}`;
const capFragment = `
uniform sampler2D ridge;
uniform sampler2D cloth;
uniform vec2 eye;
varying vec2 local;
varying vec2 center;
varying float macro;
varying vec4 info;
void main(){
  vec2 p=local;
  float a=atan(p.y,p.x), seed=info.w;
  p*=1.+.023*sin(a*3.+seed)+.012*sin(a*7.-seed)+.008*sin(12.*a+seed);
  p.x*=1.+.13*p.y;
  p.y-=.08*p.x*p.x;
  p.y-=.19*pow(max(.0,-p.y),3.);
  float r=length(p);
  float aa=clamp(fwidth(r)*.72,.01,.21);
  float footprint=length(vec2(p.x-.035,p.y+.126));
  float alpha = (1.-smoothstep(.88,1.22,footprint))*.35*info.y;
  if(r>1.+aa && alpha<.01) discard;
  float z=sqrt(max(.0,1.-r*r));
  vec3 n=normalize(vec3(p.x*.78,p.y,z+.01));
  float facing=1.-max(n.z,0.);
  vec2 glass=center/vec2(1672.,941.)+vec2(-n.x,-n.y)*.021;
  vec3 base=texture2D(cloth,clamp(glass,0.,1.)).rgb;
  vec2 uv=vec2(.5,.63)+vec2(-.47,-.385)*n.xy+eye*vec2(.13,.073);
  uv.y+=-.12*n.x+.11*n.x*n.x;
  vec3 peak=texture2D(ridge,clamp(uv,.003,.997)).rgb;
  float band=(1.-smoothstep(-.03,.42,n.y))*(1.-smoothstep(.78,1.,r))*macro;
  float sky=smoothstep(.36,.95,p.y-p.x*.12);
  vec3 col=base*mix(1.12,.24,smoothstep(-.64,.29,n.y))+vec3(.024,.008,.005);
  col=mix(col,pow(peak,vec3(1.56))*vec3(1.22,.93,.84),band*(.67-.22*abs(n.x)));
  col=mix(col,vec3(.48,.41,.38),sky*.34);
  col+=pow(facing,3.)*vec3(.138,.062,.031);
  float caustic=exp(-332.*pow(abs(r-.87),2.))*(1.-smoothstep(-.91,-.55,p.y+.17*p.x));
  col+=vec3(1.28,.86,.71)*caustic*(.6+.28*sin(seed+p.x*12.)+.13*cos(seed*3.+p.x*35.));
  float lip=length((p-vec2(.06,-.095))*vec2(.96,.9));
  col+=exp(-1800.*pow(abs(lip-.935),2.))*vec3(.84,.77,.74)*smoothstep(-.05,.67,p.y-p.x*.35);
  float reflectance=exp(-27.*dot((n.xy-vec2(-.39,.55))*vec2(.7,2.1),(n.xy-vec2(-.39,.55))*vec2(.7,2.1)));
  col+=vec3(1.,.92,.86)*(reflectance*.29+pow(reflectance,6.)*.43);
  float facet=exp(-97.*dot(n.xy-vec2(.39,-.68),n.xy-vec2(.39,-.68)));
  col+=vec3(.99,.72,.58)*facet;
  vec3 spray=mix(peak*.14+vec3(.027,.012,.009),vec3(.94,.86,.81),smoothstep(.7,.97,r));
  spray+=vec3(.97,.95,.9)*(reflectance+facet);
  col=mix(spray,col,info.y);
  float shape=1.-smoothstep(1.-aa,1.+aa,r);
  gl_FragColor=vec4(mix(vec3(.018,.003,.001),col,shape),max(alpha,shape)*info.z);
  #include <colorspace_fragment>
}`;

export function lenses(scene,cloth,ridge,count){
  const geometry=new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry());
  const beads=new THREE.InstancedBufferAttribute(new Float32Array(count*4),4);
  const lens=new THREE.InstancedBufferAttribute(new Float32Array(count*4),4);
  geometry.setAttribute('bead',beads);
  geometry.setAttribute('lens',lens);
  const eye=new THREE.Vector2();
  const material=new THREE.ShaderMaterial({
    uniforms:{cloth:{value:cloth},ridge:{value:ridge},eye:{value:eye}},
    transparent:true,depthWrite:false,vertexShader:capVertex,fragmentShader:capFragment
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.renderOrder=5;
  mesh.frustumCulled=false;
  scene.add(mesh);
  let index=0;
  return {
    add(x,y,w,h,rotation,onCloth,alpha,seed){
      if(index>=count) return;
      beads.setXYZW(index,x,941-y,w,h);
      lens.setXYZW(index,rotation,onCloth,alpha,seed);
      index++;
    },
    flush(px,py){
      eye.set(px,py);
      geometry.instanceCount=index;
      beads.needsUpdate=lens.needsUpdate=true;
      index=0;
    }
  };
}

// Each impacting bead creates a transient, corrugated sheet with a free lip.
export function makeCrown(scene){
  const g=new THREE.PlaneGeometry(1,1,120,9);
  const points=g.getAttribute('position');
  const mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({
    uniforms:{alpha:{value:0}},
    vertexShader:`
      varying vec2 v;
      void main(){
        v=vec2(uv.x,1.-uv.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      uniform float alpha;
      void main(){
        float lip=max(.035,fwidth(v.y)*1.3);
        float rim=smoothstep(1.-lip,1.,v.y);
        float glint=pow(abs(sin(39.*v.x+v.y*.82+sin(v.x*32.))),17.);
        float shine=max(rim,glint*.8);
        vec3 col=mix(vec3(.39,.17,.09),vec3(1.,.96,.91),shine);
        float edge=smoothstep(.72,.96,v.y);
        gl_FragColor=vec4(col,alpha*(.145+edge*.14+rim*.66+glint*.42));
        #include <colorspace_fragment>
      }`,
    side:THREE.DoubleSide,transparent:true,depthWrite:false
  }));
  mesh.frustumCulled=mesh.visible=false;
  mesh.renderOrder=4;
  scene.add(mesh);
  return function(x,y,t,r,seed,glass){
    mesh.visible=t>=0&&t<1;
    if(!mesh.visible) return;
    const lift=Math.sin(t*Math.PI)*r;
    for(let k=0;k<=120;k++){
      const u=k*Math.PI/60;
      const phase=5*u+seed+.35*Math.sin(3*u);
      const spike=(.5+.5*Math.sin(phase))**6;
      const height=lift*(.225+(.4+.18*Math.cos(u*2.3+seed))*spike+.09*Math.sin(8*u+seed));
      for(let j=0;j<=9;j++){
        const v=j/9;
        const radius=r*(.21+.47*t+Math.pow(v,3.6)*(.24+spike*.38));
        const dx=radius*Math.cos(u)-t*v*r*.15+.15*r*v*Math.sin(3*u+seed);
        const dy=.26*dx+radius*.22*Math.sin(u)+v*height;
        points.setXYZ(j*121+k,x+dx,941-y+dy,85);
        if(j===9&&spike>.935){
          const bead=r*.065*spike;
          glass.add(x+dx,y-dy,bead,bead*1.15,.21,0,Math.min(1,(1-t)*2),u);
        }
      }
    }
    points.needsUpdate=true;
    mesh.material.uniforms.alpha.value=Math.min(1,(1-t)*2);
  };
}
