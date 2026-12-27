import{b as X,f as oe,d as ne,c as se,h as re,e as ie,t as le,l as K,p as ce,v as de,a as Q,g as ee,i as pe,r as fe,j as ve}from"./layout-DKK_IlJO.js";import{P as L,b as J,D as ue,M as B,c as me,S as he,O as ge,G as _,d as H,V as R,e as xe}from"./three-D7tGcOMB.js";const ye=941,we=Math.PI*2,{sin:C,cos:I,pow:be,max:ze,min:ke}=Math,Z=(a,c,r)=>{let n=ze(0,ke(1,(r-a)/(c-a)));return n*n*(3-2*n)};function Y(a,c){for(let r=1;r<a.length;r++)if(c<=a[r][0]){let[n,t]=a[r-1],[e,s]=a[r];return t+(s-t)*(c-n)/(e-n)}return a.at(-1)[1]}const Me=[[1179,581.6],[1187,582.9],[1206,589.4],[1222,593.7],[1248,600.8],[1274,606.4],[1292,609.3],[1313,612],[1327,612.8],[1340,611.8],[1354,609.4],[1367,605.6],[1389,598.6],[1412,590.7],[1423,588.5],[1433,588.8],[1449,592.3],[1459,595.7],[1464,596.6],[1469,594.2],[1474,586.4],[1480,571.8],[1487,553],[1493,542.6],[1499,536],[1505,530]];function Se(a,c,r){if(r){let i=247+(539+6*a-247)*c,f=Y([[247,1545.4],[310,1546],[393,1547.3],[463,1547.8],[505,1547.5],[540,1544.9],[550,1545]],i);return[f+(1672-f)*a,i]}let n=1179+326*a,t=235+(Y(Me,n)-235)*c,e=Y([[235,1202.8],[280,1200.8],[332,1199.7],[375,1198.3],[420,1196.5],[458,1195.3],[490,1194.3],[516,1192.7],[524,1192.1],[545,1189.4],[560,1187.1],[574,1183.4],[582,1179.4],[618,1179.4]],t),s=Y([[235,1503.5],[300,1504.4],[366,1504.5],[464,1505.2],[500,1504.7],[520,1503.8],[530,1505.5],[542,1506],[600,1506]],t),y=Z(.83,1,c);return[(e+(s-e)*a)*(1-y)+y*n,t]}function E(a,c,r=!1,n=!1){const t=r?38:94,e=48,s=new L(1,1,t,e),y=s.attributes.position,D=s.attributes.uv,i=[];for(let u=0;u<=e;u++)for(let x=0;x<=t;x++){let d=x/t,m=u/e,V=u*(t+1)+x,[w,b]=Se(d,m,r);D.setXY(V,r?(w-1542)/130:(w-1174)/336,1-(b-(r?247:235))/(r?309:384)),i.push([w,b])}let f=new J({transparent:!0,depthWrite:!1,side:ue,uniforms:{art:{value:c},shade:{value:0},pale:{value:r?1:0}},vertexShader:`varying vec2 st;varying vec3 N;varying vec3 V;
 void main(){st=uv;N=normal;V=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform sampler2D art;varying vec2 st;varying vec3 N;varying vec3 V;
 uniform float shade;uniform float pale;
 void main(){
 vec3 n=normalize(N);vec3 col=texture2D(art,st).rgb;
 float bend=clamp(n.x*-.68+n.y*.34,-.32,.17);
 float broad=(1.-smoothstep(420.,680.,V.y));
 float sun=(bend*.55+.025*broad*sin((V.x-1180.)*.021+shade))*(1.-.3*pale);
 col*=1.+sun*vec3(.79,.99,1.17);col+=vec3(.028,.021,.011)*max(0.,bend);
 gl_FragColor=vec4(col,texture2D(art,st).a);}`});const g=new B(s,f);return f.forceSinglePass=!0,g.renderOrder=22,g.frustumCulled=!1,a.add(g),(u,x=0)=>{let d=u*we+(r?-.42:0),m=(.5+.5*I(2*d-2.25))**3,V=(.5+.5*I(d-1.3))**3,w=.2+.092*x+.53*m+.2*V+.05*C(4*d);f.uniforms.shade.value=d*3;for(let b=0;b<=t;b++){let S=b/t,q=r?.6+S*.5:S;const N=n?1-Z(.68,.992,S):1;let z=0,p=0,k=0;for(let F=0;F<=e;F++){let A=F/e,T=F*(t+1)+b,[U,P]=i[T];const G=C(3*d-3.25*q-3.9*A+.6)+.4*C(5*d-6.7*q-4.6*A+2.7),o=be(A,5),l=N*(A*(.218*w+.072*G)+o*(.95*w+.245*C(d*4-5*q-3.6*A+3)+.22*C(2*d-q*6)+.106)),v=F>0?P-i[T-t-1][1]:0;z+=v*(1-I(l)),p+=v*C(l),k+=v*N*A*(.038*w+.014*G-.011*I(d*2+A*4.4-q*3));const j=Z(.12,1,A)*N;let O=k+j*(.018*p+C(d*2-3*q-A)*1.6),$=z+.025*p;y.setXYZ(T,U+O,ye-P+$,105+p)}}y.needsUpdate=!0,s.computeVertexNormals()}}const te=`
vec3 dyeSeed(vec2 grid){
  vec3 p=fract(grid.xyx*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.xxy+p.yzz)*p.zyx);
}

vec3 paintMarks(vec3 c,vec2 point,vec2 axis,float strength,float viewpoint){
  // Follow the main sweep of the brush, with small eddies across the grain.
  vec2 u=vec2(dot(point,axis),dot(point,vec2(-axis.y,axis.x)));
  vec2 pixel=max(fwidth(u),vec2(.18));
  float band=sin(.026*u.y+sin(u.x*.015))+.46*cos(.057*u.x-.011*u.y);
  u.y+=1.55*sin(.067*u.x+.3*band)+2.8*band;

  // Stagger neighbouring rows. Long marks have a fine umber shadow under
  // the raised light edge. The length, tilt and broken tips vary per strand.
  vec2 grid=vec2((u.x+243.72*floor(u.y/5.5))/39.,u.y/5.5);
  vec3 seed=dyeSeed(floor(grid));
  vec2 cell=fract(grid)-.5;
  float x=cell.x/(.095+.38*seed.x);
  float y=cell.y*5.5+(.5-seed.y)*2.38+x*(seed.z-.5)*1.46+.21*x*x;
  float taper=max(0.,1.-x*x);
  float aa=.55*pixel.y;
  float size=(.27+.42*seed.z)*sqrt(taper);
  float ridge=1.-smoothstep(size-aa,size+aa,abs(y));
  float cut=1.-smoothstep(.27-aa,.27+aa,abs(y+1.06));
  float hair=(ridge-.48*cut)*smoothstep(0.,.35,taper);
  hair*=smoothstep(.21,.83,seed.z+.18*band)*min(1.,1.05/pixel.y);

  // Pigment pools in small irregular fields. Dots, unlike the water glints,
  // keep their position relative to the paint at every camera displacement.
  vec2 field=u/vec2(3.72,3.18);
  vec3 grain=dyeSeed(floor(field));
  vec2 d=(fract(field)-.5+.45*(grain.xy-.5))*vec2(2.8,3.18);
  float radius=.21+.63*grain.z;
  float pigment=1.-smoothstep(radius-aa,radius+aa,length(d));
  float pool=sin(.044*u.x+.82*band)+.65*cos(.086*u.y)+.44*band;
  pigment*=smoothstep(.29,1.14,grain.x+.4*pool)*min(1.,1.07/pixel.y);

  vec3 light=mix(vec3(1.,.89,.57),vec3(.89,1.,1.),smoothstep(-.18,.36,c.b-c.r));
  vec3 shade=mix(vec3(.28,.09,.33),vec3(.87,.21,.065),smoothstep(.05,.68,c.r-c.b));
  vec3 dab=grain.y>.42?light:shade;
  vec3 result=c+(light-c)*max(hair,0.)*.67+(c-shade)*min(hair,0.)*.54;
  result+=pigment*(dab-c)*(.31+.39*grain.z);
  // A change in the viewing angle only changes the grazing reflection.
  // The underlying bristles and flecks never slide over their surface.
  float angle=grain.x+.2*band-.28-.56*viewpoint;
  float glint=1.-smoothstep(0.,.21,abs(angle));
  result+=(vec3(1.,.94,.84)-result)*glint*pigment*.72;
  return mix(c,result,strength);
}
`,ae=`
  uniform float phase;
  const float TAU=6.28318530718;
  vec3 wave(vec2 q,vec2 dir,float cycles,float slope,float offset,float d){
    float k=.040244*cycles*cycles;
    float a=k*dot(dir,q)+TAU*cycles*phase+offset;
    float aa=1.-smoothstep(1.45,3.35,k*d);
    return vec3(dir*cos(a),sin(a))*(slope*aa);
  }
  vec3 swellAt(vec2 q,float d){
    return wave(q,vec2(.12,.993),3.,.063,.6,d)
          +wave(q,vec2(-.32,.947),4.,.063,1.7,d)
          +wave(q,vec2(.56,.828),5.,.049,4.1,d);
  }`;function Ae(a,c){const n=new Float32Array(25600);let t=91;function e(){return t=Math.imul(t,1664525)+1013904223>>>0,t/4294967296}for(let f=0;f<6400;f+=4){const g=18+1636*e(),u=12+154*e(),x=.4+.6*u/166;for(let d=0;d<4;d++){const m=(f+d)*4;n[m]=g+(e()-.5)*32*x,n[m+1]=u+(e()-.5)*5*x,n[m+2]=e(),n[m+3]=e()}}const s=new a.InstancedBufferGeometry;s.setIndex([0,1,2,0,2,3]);const y=[-1,-1,0,1,-1,0,1,1,0,-1,1,0];s.setAttribute("position",new a.Float32BufferAttribute(y,3)),s.setAttribute("seed",new a.InstancedBufferAttribute(n,4)),s.instanceCount=6400;const D=new a.ShaderMaterial({transparent:!0,depthWrite:!1,uniforms:{phase:c},vertexShader:`
      ${ae}
      attribute vec4 seed;
      varying vec2 local;
      varying vec4 tint;
      void main(){
        float h=seed.y;
        vec2 ray=vec2(seed.x-824.,870.);
        vec2 q=ray*6.2/h;
        vec3 swell=swellAt(q,6.2*length(ray)/(h*h));
        float depth=h/166.;
        float crest=smoothstep(-.021,.132,swell.z-.45*swell.y);
        float track=(seed.x-680.)/(72.+.48*h);
        float sun=exp(-track*track);
        float light=crest*smoothstep(12.,42.,h)*(.38+.49*seed.w+.13*sun);
        vec3 color=mix(vec3(.23,.86,1.),vec3(1.,.993,.898),crest*(.69*seed.w+.31*sun));
        tint=vec4(color,light);
        // The lift and lateral drift are the two components of the water
        // particle's orbit. The nearest strokes occupy more of the image.
        vec2 center=vec2(seed.x,941.-375.5-h)+depth*vec2(51.*swell.x,17.*swell.z);
        float width=(1.22+6.4*seed.z*seed.z*seed.z)*(.42+.58*depth);
        float height=(.89+.61*seed.w)*(.62+.38*depth);
        local=position.xy;
        vec2 stroke=local*vec2(width,height);
        stroke.y+=stroke.x*(.42*(seed.w-.5)-1.7*swell.x);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(center+stroke,3.,1.);
      }`,fragmentShader:`
      varying vec2 local;
      varying vec4 tint;
      void main(){
        // Taper each stroke to a point and soften subpixel ends at a distance.
        float radius=length(local*vec2(1.,1.28+.28*local.x));
        float softness=clamp(.55*fwidth(radius),.32,.88);
        float paint=1.-smoothstep(.78-softness,.78+softness,radius);
        gl_FragColor=vec4(tint.rgb,tint.a*paint);
      }`}),i=new a.Mesh(s,D);return i.name="Sea glints",i.renderOrder=-1,i.frustumCulled=!1,i}function je(a,c,r){const n={value:0},t=new a.Mesh(new a.PlaneGeometry(1672,367),new a.ShaderMaterial({uniforms:{painting:{value:r},phase:n},vertexShader:`
        varying vec2 px;
        void main(){
          px=vec2(1672.*uv.x,563.-367.*uv.y);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,fragmentShader:`
        varying vec2 px;
        uniform sampler2D painting;
        ${te}
        ${ae}
        void main(){
          vec2 p=px;
          vec3 ink=texture2D(painting,vec2(p.x/1672.,(563.-p.y)/367.)).rgb;
          if(p.y<375.)ink=paintMarks(ink,vec2(p.x,-p.y),vec2(.8746,.4848),.54,0.);
          float edge=smoothstep(376.,382.,p.y)*(1.-smoothstep(545.,551.,p.y));
          if(edge<.001){gl_FragColor=vec4(ink,1.);return;}
          float h=max(4.,p.y-375.5);
          // Analytic pinhole ray from 6.2 m above water, focal length 870 px.
          vec2 ray=vec2(p.x-824.,870.);
          vec2 q=ray*6.2/h;
          float d=6.2*length(ray)/(h*h);
          vec3 swell=swellAt(q,d);
          vec3 small=wave(q,vec2(-.65,.76),6.,.041,2.5,d)
                    +wave(q,vec2(.34,.94),7.,.042,1.2,d)
                    +wave(q,vec2(.77,.638),8.,.036,.1,d)
                    +wave(q,vec2(-.269,.963),10.,.028,3.6,d)
                    +wave(q,vec2(.46,.888),12.,.018,5.3,d);
          vec3 w=swell+small;
          vec3 n=normalize(vec3(-w.xy,1.));
          vec3 eye=normalize(vec3(-ray,h));
          vec3 sun=normalize(vec3(-.172,1.,.316));
          vec3 spec=reflect(-eye,n)-sun;
          float track=(p.x-680.)/(72.+.48*h);
          float trail=exp(-track*track);
          // Shape into horizontal brush dashes with the dry paint grain.
          float tooth=clamp((ink.g-.245)*3.1,-.34,.80);
          float slope=dot(spec.xy,vec2(.88,.12));
          float glow=exp(-17.*dot(spec,spec));
          float spark=exp(-190.*slope*slope-180.*spec.z*spec.z);
          float shimmer=smoothstep(.38,.95,spark+.23*tooth+.20*w.z);
          float breakwave=smoothstep(.120,.205,w.z+.017*tooth);
          float crest=smoothstep(.063,.145,w.z-.5*w.y+.015*tooth);
          float strength=smoothstep(8.,51.,h);
          vec3 c=ink;
          c*=1.+strength*(.65*w.z-.9*w.y-.17*small.x);
          c+=vec3(.008,.132,.056)*crest;
          c+=vec3(.03,.026,.013)*glow;
          c=mix(c,vec3(.56,.92,.99),breakwave*(.27+.24*tooth));
          c=mix(c,vec3(1.,.992,.887),shimmer*(.40+.39*trail)*clamp(.72+tooth*.64,.45,1.));
          gl_FragColor=vec4(mix(ink,c,edge*strength),1.);
        }`}));return t.position.set(836,941-379.5,2),c.add(t,Ae(a,n)),e=>{n.value=e-Math.floor(e)}}const qe=`
  varying vec2 st;
  uniform float breeze;
  uniform float lag;
  uniform float blade;
  uniform float reach;
  uniform float shadowWeight;
  void main(){
    st=uv;
    vec3 p=position;
    float f=uv.x*(.34+.66*uv.x);
    float local=breeze-.46*lag-.46*uv.x;
    float wind=.61+.39*pow(.5+.5*cos(2.*local-2.25),2.);
    float bend=wind*(sin(2.74*local-lag)+.27*sin(4.93*local+2.1*lag));
    p.y+=blade*f*reach*(10.*bend+1.25*sin(local*3.+uv.y*1.6));
    p.x+=blade*f*reach*(3.1*bend+1.18*cos(2.*local+uv.x));
    p.z+=blade*f*5.*bend;
    float folded=pow(.5+.5*cos(2.*breeze-2.25),3.);
    float weight=1.-smoothstep(.12,.62,uv.x);
    p.y+=shadowWeight*weight*folded*3.25;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,Fe=`
  ${te}
  uniform sampler2D pigment;
  uniform float breeze;
  uniform float blade;
  uniform float lag;
  uniform vec2 dimensions;
  uniform vec2 grain;
  uniform float load;
  uniform float floorFade;
  uniform float viewpoint;
  varying vec2 st;
  void main(){
    vec4 c=texture2D(pigment,st);
    if(c.a<.001)discard;
    vec2 point=st*dimensions;
    c.rgb=paintMarks(c.rgb,point,grain,load,viewpoint);
    vec2 line=vec2(.94,1.37)/dimensions;
    float left=texture2D(pigment,st-line).a;
    float right=texture2D(pigment,st+line).a;
    c.rgb=mix(c.rgb,vec3(1.,.84,.56),max(left-right,0.)*.31);
    c.rgb*=1.-.22*max(right-left,0.);
    float distanceToFoot=point.x*.16+(740.-point.y);
    c.a*=1.-floorFade*smoothstep(480.,640.,distanceToFoot);
    c.rgb*=1.+blade*.1*st.x*sin(breeze*2.55-lag-2.*st.y);
    gl_FragColor=c;
  }`;function De(a,c,r,n,t,e){const{name:s,x:y,y:D,w:i,h:f}=c,g=s.startsWith("leaf"),u=g?Number(s.at(-1)):0,x=g||s==="ribbon",d={columns:[1.46,.52],canopy:[.35,.42],terrace:[-.29,.68],lounge:[1.21,.32],ribbon:[.08,.21]},[m,V]=d[s]??(g?[.41,.46]:[.02,.21]),w=x?new L(i,f,34,7):new L(i,f,1,s==="terrace"?ee.length-1:1),b=new J({vertexShader:qe,fragmentShader:Fe,transparent:!0,depthWrite:!1,depthTest:!1,uniforms:{pigment:{value:r},dimensions:{value:new R(i,f)},grain:{value:new R(Math.cos(m),Math.sin(m))},load:{value:V},floorFade:{value:0},viewpoint:e,breeze:n,reach:{value:1},shadowWeight:{value:s==="ribbon"?1:0},blade:{value:g?Math.min(1,i/148+.14):0},lag:{value:.16+.119*u+.22*Math.sin(u*3.6)}}}),S=new B(w,b);return S.name=s,S.renderOrder=g?40+u:t+4,S.position.set(y+i*.5,941-D-f*.5,t+40),a.add(S),S}async function Ce(a){const c=a.map(o=>o.id),r=new me,n=new he,t=new ge(0,1672,941,0,.1,2400);t.position.z=1e3;const e={pier:new _,floor:new _,sea:new _,plant:new _,seat:new _,prints:new _};n.add(...Object.values(e));const s=await Promise.all(X.map(o=>r.loadAsync(oe(o.name)))),y={value:0},D={value:0},i=o=>s[X.findIndex(l=>l.name===o)],f=await ne(a,o=>i(o).image);for(const[o,l]of Object.entries(f)){const v=i(o);v.image=l,v.needsUpdate=!0}for(const[o,l]of X.entries())["post","red","water","cord"].includes(l.name)||De(e[se(l.name)],l,s[o],y,o,D);const g=je(H,e.sea,i("water")),u=E(e.prints,i("red"),!1,re(a)),x=E(e.prints,i("post"),!0),d=ie(H,e.sea,e.seat),m=document.createElement("canvas"),V=document.createElement("canvas");le(V,i("columns").image);function w(o,l){const v=new xe(o);v.premultiplyAlpha=!0;const j=new J({uniforms:{pigment:{value:v}},vertexShader:`varying vec2 st;
        void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 st;uniform sampler2D pigment;
        void main(){gl_FragColor=texture2D(pigment,st);}`,transparent:!0,premultipliedAlpha:!0,depthTest:!1,depthWrite:!1}),O=new B(new L,j);return O.renderOrder=l,n.add(O),s.push(v),O}const b=w(m,23),S=w(V,52),q=e.floor.getObjectByName("terrace"),N=e.seat.getObjectByName("lounge");let z=1,p=1,k=K(z,p),F=-1;function A(o,l){z=o,p=l,k=K(z,p),N.material.uniforms.floorFade.value=z/p<1.16?.92:0;for(const h of e.plant.children)h instanceof B&&(h.material.uniforms.reach.value=Math.min(1.85,Math.max(1,.74/k.plant.sy)));F=-1;for(const h of Object.keys(e)){const M=e[h],W=k[h];M.position.set(W.x,p-W.y-941*W.sy,0),M.scale.set(W.sx,W.sy,1)}const v=q.geometry.attributes.position,j=q.geometry.attributes.uv;for(let h=0;h<v.count;h++){const M=ee[Math.floor(h/2)];v.setY(h,667-pe(M,p/k.floor.sy-941)),j.setY(h,(941-M)/548)}v.needsUpdate=!0,j.needsUpdate=!0,q.geometry.computeBoundingSphere();const O=fe(m,k,z,p,i("cord").image);b.material.uniforms.pigment.value.needsUpdate=!0;const $=ve(k,z,p);for(const[h,M]of[[b,O],[S,$]])h.position.set(M.x+M.w/2,p-M.y-M.h/2,100),h.scale.set(M.w,M.h,1)}function T(o){const l=Q(z,p,o);D.value=o,t.position.set(l.x,-l.y,1e3),t.top=p,t.bottom=p-p/l.zoom,t.right=z/l.zoom,t.updateProjectionMatrix(),e.sea.position.x=k.sea.x+l.sea,e.plant.position.x=k.plant.x+l.plant,F=o}let U=0,P=0;function G(o,l,v){F!==l&&T(l);const j=o/10;y.value=j*2*Math.PI,U+=((v===c[0]?1:0)-U)*.083,P+=((v===c[1]?1:0)-P)*.083,g(j),u(j,U),x(j,P),d(o/15%1)}return{scene:n,camera:t,staticView:document.createElement("div"),update:G,resize:A,targets(){return ce(de(k.prints,Q(z,p,F)),c)},dispose(){s.forEach(o=>o.dispose()),n.traverse(o=>{o instanceof B&&(o.geometry.dispose(),o.material.dispose())}),n.clear()}}}export{Ce as veranda};
