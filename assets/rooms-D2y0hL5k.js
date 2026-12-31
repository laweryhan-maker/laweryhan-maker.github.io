import{c as V,l as q}from"./images-ByzHGwRk.js";import{C as Q,S as U,O as X,V as D,T as F,B as K,P as Y,a as J,b as N,M as Z}from"./three-DoIvs64f.js";const _=new WeakMap;class tt{constructor(s,r,c,l){this.works=s,this.images=r,this.webgl=c,this.scene.background=new Q(l),this.camera.position.z=1e3,this.ratios=s.map((p,n)=>r[V(n)].width/r[V(n)].height),this.levels=s.map(()=>({value:0})),this.staticView.style.cssText="display:block;width:100%;height:100%;",this.staticView.role="img",this.staticView.setAttribute("aria-label",s.map(p=>p.alt).join(" · ")),this.ctx=c?null:this.staticView.getContext("2d")}works;images;webgl;scene=new U;camera=new X(0,1,1,0,.1,1600);staticView=document.createElement("canvas");ratios;levels;ctx;textures=new Map;meshes=[];clock={value:0};viewport={value:new D(1,1)};areas=[];hovered="";layout;texture(s){const r=this.images[s];let c=_.get(r);if(!c){const l=new F(r);l.needsUpdate=!0,c={texture:l,users:0},_.set(r,c)}return this.textures.has(r)||(this.textures.set(r,c),c.users++),c.texture}ambientLight(){const s=document.createElement("canvas");s.width=5,s.height=4;const r=s.getContext("2d");r.imageSmoothingQuality="high",r.drawImage(this.images[V(0)],0,0,5,4);const c=document.createElement("canvas");c.width=256,c.height=192;const l=c.getContext("2d");l.fillStyle="#080e1f",l.fillRect(0,0,c.width,c.height),l.globalAlpha=.29,l.drawImage(s,0,0,c.width,c.height),l.globalAlpha=1;const p=l.createRadialGradient(128,65,36,128,65,153);return p.addColorStop(0,"rgba(11,17,33,0)"),p.addColorStop(1,"rgba(6,11,24,.92)"),l.fillStyle=p,l.fillRect(0,0,c.width,c.height),this.images["reflected-light"]=c,this.surface("reflected-light")}surface(s,r={}){const c=this.images[s],{depth:l,dye:p="",bend:n="",transparent:e=!1}=r,t=this.ctx;if(t)return(u,g=[0,0,1,1])=>{const[b,S,j,v]=g;t.save(),r.staticShadow&&(t.shadowColor="rgba(61, 26, 8, .53)",t.shadowBlur=u.h*.033,t.shadowOffsetY=u.h*.018),t.drawImage(c,b*c.width,S*c.height,j*c.width,v*c.height,u.x,u.y,u.w,u.h),t.restore()};const i=l?new K(1,1,l):new Y(1,1,n?32:1,n?48:1),o=new D,f=new J,m=new N({uniforms:{clock:this.clock,imageMap:{value:this.texture(s)},projectionMap:{value:r.reflectsScreen?this.texture(V(0)):null},lightLevel:this.levels[r.highlight??-1]??{value:0},extent:{value:o},source:{value:f},viewport:this.viewport},transparent:e,depthWrite:!e,vertexShader:`
        uniform float clock;
        varying vec2 coord;
        void main() {
          coord = vec2(uv.x, 1. - uv.y);
          vec3 vertex = position;
          ${n}
          gl_Position = projectionMatrix * modelViewMatrix * vec4(vertex, 1.);
        }
      `,fragmentShader:`
        uniform sampler2D imageMap;
        uniform sampler2D projectionMap;
        uniform float clock;
        uniform float lightLevel;
        uniform vec2 extent;
        uniform vec4 source;
        uniform vec2 viewport;
        varying vec2 coord;

        vec4 paint(vec2 point) {
          vec2 st = source.xy + point * source.zw;
          return texture2D(imageMap, vec2(st.x, 1. - st.y));
        }

        void main() {
          vec4 pigment = paint(coord);
          ${p}
          if (lightLevel > 0.) {
            vec2 inset = min(coord, 1. - coord) * extent;
            float edgeLight = 1. - smoothstep(.6, 1.7, min(inset.x, inset.y));
            pigment.rgb = mix(pigment.rgb, vec3(1., .9, .72), lightLevel * (.048 + .57 * edgeLight));
          }
          gl_FragColor = pigment;
        }
      `}),y=new Z(i,m);return y.name=s,y.renderOrder=this.meshes.length,this.meshes.push(y),this.scene.add(y),(u,g=[0,0,1,1])=>{o.set(u.w,u.h),f.set(...g),y.position.set(u.x+u.w/2,this.camera.top-u.y-u.h/2,y.renderOrder*20),y.scale.set(u.w,u.h,1)}}shadow(s=!1){if(!this.webgl)return()=>{};const r=this.surface(V(0),{transparent:!0,dye:`
        float spread = source.x;
        vec2 center = (coord - .5) * extent;
        vec2 halfSize = extent * .5 - spread;
        vec2 light = vec2(${s?".238":"-.046"}, .286);
        vec2 diffuse = abs(center - light * spread) - halfSize;
        vec2 contact = abs(center - light * spread * .22) - halfSize;
        float d = length(max(diffuse, vec2(0.))) / spread;
        float c = length(max(contact, vec2(0.))) / spread;
        float alpha = .235 * exp(-d*d*7.5) + .174 * exp(-c*c*160.);
        pigment = vec4(.365, .141, .045, alpha);
      `});return({x:c,y:l,w:p,h:n})=>{const e=Math.max(9,Math.min(p,n)*(s?.069:.092));r({x:c-e,y:l-e,w:p+e*2,h:n+e*2},[e,0,0,0])}}resize(s,r){const{camera:c,ctx:l,staticView:p}=this;if(c.right=s,c.top=r,c.updateProjectionMatrix(),this.viewport.value.set(s,r),l){const e=Math.min(window.devicePixelRatio,2);p.width=Math.round(s*e),p.height=Math.round(r*e),l.scale(e,e),l.imageSmoothingQuality="high",l.fillStyle="#"+this.scene.background.getHexString(),l.fillRect(0,0,s,r)}if(this.areas=this.layout(s,r).map((e,t)=>{const i=Math.max(44,e.w),o=Math.max(44,e.h);return{id:this.works[t].id,x:e.x+(e.w-i)/2,y:e.y+(e.h-o)/2,w:i,h:o}}),l&&s<r&&this.works.length===1&&this.works[0].id==="star-sea"&&this.works[0].preview){const e=l.createLinearGradient(0,0,0,r);e.addColorStop(0,"rgba(7, 13, 32, .72)"),e.addColorStop(.18,"transparent"),e.addColorStop(.81,"transparent"),e.addColorStop(1,"rgba(7, 13, 32, .82)"),l.fillStyle=e,l.fillRect(0,0,s,r)}const n=this.areas.find(e=>e.id===this.hovered);l&&n&&(l.strokeStyle="rgba(252, 227, 196, .88)",l.lineWidth=2,l.strokeRect(n.x,n.y,n.w,n.h))}targets(){return this.areas}update(s,r,c){const l=s-this.clock.value;this.clock.value=s,this.ctx&&this.hovered!==c&&(this.hovered=c,this.resize(this.camera.right,this.camera.top));const p=l>0?1-Math.exp(-l*13):1;this.levels.forEach((n,e)=>{const t=this.works[e].id===c?1:0;n.value+=(t-n.value)*p})}dispose(){for(const s of this.meshes)s.geometry.dispose(),s.material.dispose();this.scene.clear(),this.meshes.length=0;for(const[s,r]of this.textures)--r.users===0&&(r.texture.dispose(),_.delete(s));this.textures.clear(),this.staticView.width=this.staticView.height=1}}const et=`
  float branch = smoothstep(.28, .78, coord.y);
  float pulse = .7 * sin(.72 * clock) + .3 * sin(1.33 * clock + .82);
  vec2 shadow = coord;
  shadow.x -= (.005 + .013 * coord.x) * pulse;
  shadow.y += .006 * sin(.8 * clock - 1.4 * branch) * (.5 + coord.x);
  pigment = paint(shadow);
`,I=`
  float shaft = smoothstep(.68, .87, pigment.r) * (1. - smoothstep(.0, .63, coord.x));
  pigment.rgb *= 1. + shaft * .026 * sin(clock * .57 + coord.x * 4. + coord.y * 2.5);
`,st=`
  if (coord.x > .61 && coord.y > .58) {
    float wave = sin(327. * coord.y + clock * 2. + coord.x * 3.)
               + sin(179. * coord.y - clock * 1.38);
    float shine = smoothstep(.67, .98, coord.y) * smoothstep(.7, 1.8, wave);
    pigment.rgb += shine * vec3(.081, .076, .067);
  }
`,T=`
  vec2 dist = min(coord, 1. - coord) * extent;
  float edge = min(dist.x, dist.y);
  float sun = 1. - smoothstep(0., 1.6, edge);
  pigment.rgb = mix(pigment.rgb, vec3(.95, .78, .57), .55 * sun);
  float sill = smoothstep(.65, 1.15, coord.y);
  pigment.rgb *= 1. - sill * .57 * sun;
`,ot=`
  vec2 point = coord;
  float portrait = 1. - smoothstep(.55, 1.6, extent.x / extent.y);
  float depth = max(0., coord.y - .754);
  point.y += portrait * .15 * smoothstep(.75, 1., coord.y);
  float falloff = 1. - smoothstep(.924, 1.08, point.y);
  float x = point.x * source.z + source.x;
  float ray = (x - .503) / (.043 + depth * .16);
  float pool = exp(-.7 * ray * ray);
  if (point.y > .754) {
    float frequency = 1. / (.035 + point.y - .754);
    float swell = .67 * sin(5.13 * frequency + 16. * x + clock * 1.46)
                + .32 * sin(8.47 * frequency - clock * 2.15 - 51. * x);
    float fine = sin(444. * point.y + 21. * x + clock * 2.22);
    float wake = smoothstep(.0, .052, depth) * pool;
    point.x += .0048 * wake * swell / source.z;
    point.y += .0025 * wake * (swell + .24 * fine);
    if (point.y > .998) point.y = 1.996 - point.y;
    // Keep a fixed strip at the horizon; adjacent pixels across the branch
    // can otherwise choose different mip levels on some mobile GPUs.
    pigment = mix(pigment, paint(point), smoothstep(.0, .017, depth));
    vec3 glint = vec3(1., .89, .74) * wake * smoothstep(.47, .96, swell + .16 * fine);
    pigment.rgb += glint * .102;
    pigment.rgb = mix(vec3(.039, .061, .116), pigment.rgb, falloff);
  } else {
    vec2 local = vec2((x - .5) * 1.777, point.y - .602);
    float rim = 1. - smoothstep(.004, .035, abs(length(local) - .122));
    float moving = .5 + .5 * sin(atan(local.y, local.x) * 3. - clock * .62);
    pigment.rgb += vec3(.035, .042, .05) * rim * moving * smoothstep(.16, .7, pigment.b);
  }
  float top = 1. - smoothstep(.024, .176, coord.y);
  pigment.rgb *= 1. - .63 * top * portrait;
`,nt=`
  float projector = .68 * sin(clock * .61) + .32 * sin(clock * 1.28 - .3);
  pigment.rgb *= 1. + vec3(.005, .008, .012) * projector;
`,A=`
  vec2 place = (coord - .5) * 2.;
  float radius = dot(place, place);
  pigment.rgb *= .94 - .112 * radius;
  pigment.rgb += vec3(.009, .014, .031);
`,ct=`
  float projector = .68 * sin(clock * .61) + .32 * sin(clock * 1.28 - .3);
  vec3 sampleRGB = texture2D(projectionMap, vec2(coord.x, .72), 7.).rgb;
  vec3 tint = sampleRGB / max(.32, max(sampleRGB.r, max(sampleRGB.g, sampleRGB.b)));
  float energy = max(0., pigment.b - pigment.r + .039);
  vec3 sourceBlue = vec3(.1, .31, 1.);
  float envelope = energy * sin(3.14159265 * coord.x);
  pigment.rgb += (tint - sourceBlue) * envelope * .86;
  pigment.rgb += tint * projector * envelope * .21;
`,at=`
  float narrow = 1. - smoothstep(.55, 1.52, viewport.x / viewport.y);
  vec2 offset = (coord - vec2(.5, .61)) * vec2(1.4, 3.2);
  float glow = exp(-dot(offset, offset));
  pigment.rgb += glow * narrow * vec3(.023, .035, .097) * (1. + .099 * sin(.61 * clock));
`,rt=`
  float y = coord.y;
  float delay = .46 * smoothstep(.34, .49, coord.x);
  float wind = .61 * sin(clock * .75 - y * .9 - delay) + .39 * sin(clock * 1.33 - y * 2. + .3);
  float fold = smoothstep(.05, .45, coord.x) * (1. - smoothstep(.67, .88, coord.x));
  float flutter = y * y * fold;
  vertex.x += flutter * (.012 * wind + .003 * sin(clock * 2. + coord.x * 8.));
  vertex.z += flutter * 4.6 * wind;
  vertex.y += .0027 * flutter * wind * wind * (1. - smoothstep(.88, 1., y));
`,lt=`
  float fabric = smoothstep(.12, .3, coord.x) * (1. - smoothstep(.59, .78, coord.x));
  pigment.rgb *= 1. + .024 * fabric * coord.y * sin(.89 * clock - coord.y + 11. * coord.x);
`,it=`
  float wave = sin(176. * coord.y + clock * 1.6 + 3.5 * coord.x);
  float water = smoothstep(.635, .723, coord.y) * (1. - smoothstep(.94, .97, coord.y));
  pigment.rgb += .054 * water * smoothstep(.35, 1., wave);
`,E=1672,R=941;function H(a,s,r,c,l){const p=Math.min(c,l*a),n=p/a;return{x:s-p/2,y:r-n/2,w:p,h:n}}function $(a,s){return{x:a.x-s,y:a.y-s,w:a.w+2*s,h:a.h+2*s}}function L(a,s,r,c){const l=Math.ceil(a.length/r),p=(s.h-c*(l-1))/l,n=(s.w-c*(r-1))/r;return a.map((e,t)=>{const i=Math.floor(t/r),o=Math.min(a.length-i*r,r),f=s.x+s.w/2+(t%r-(o-1)/2)*(n+c),m=s.y+p/2+i*(p+c);return H(e,f,m,n,p)})}function O(a,s,r,c,l,p,n){const e=Math.ceil(a.length/2),t=(i,o)=>{if(!i.length)return[];const f=i.length*p+(i.length-1)*n;return L(i,{x:s+o-l/2,y:r-f/2,w:l,h:f},1,n)};return[...t(a.slice(0,e),-c),...t(a.slice(e),c)]}function pt(a,s,r){const c=s.w-r*(a.length-1),l=e=>a.reduce((t,i)=>t+Math.max(44,e*i),0);let p=s.h;if(l(p)>c){let e=0,t=p;for(let i=0;i<12;i++){const o=(t+e)/2;l(o)>c?t=o:e=o}p=e}let n=s.x+(s.w-l(p)-r*(a.length-1))/2;return a.map(e=>{const t=Math.max(44,p*e),i=H(e,n+t/2,s.y+s.h/2,t,p);return n+=r+t,i})}function ft(a){const s=a.surface("plaster",{dye:I}),r=a.surface("jamb",{dye:st}),c=a.surface("oak",{dye:I}),l=a.surface("fronds",{dye:et,transparent:!0}),p=a.shadow(),n=a.works[0].triptych??a.ratios[0]>=2.2,e=n?[0,456/1380,921/1380,1]:[0,1],t=e.slice(1).map(()=>a.surface(V(0),{highlight:0,depth:6,dye:T,staticShadow:!0})),i=a.ratios.slice(1).map((o,f)=>{const m=a.shadow(),y=a.surface(V(f+1),{depth:5,dye:T,staticShadow:!0,highlight:f+1});return u=>{m(u),y(u)}});return(o,f)=>{const m=o/f,y=m<1,u=Math.min(o/E,f/R),g=Math.round(f*749/R),b=Math.round(o*46/E),S=Math.min(1,(o-b)/g*(749/1626)*1.16),j=Math.min(1,m/1.21);s({x:0,y:0,w:o-b,h:g},[0,0,S,1]),r({x:o-b,y:0,w:b,h:g}),c({x:0,y:g,w:o,h:f-g},[0,0,j,1]),l({x:0,y:0,w:Math.min(o*.34,192*f/R),h:g});const[v,...w]=a.ratios,W=w.length&&!y&&v<1.72;let d,z;if(!w.length||W){const x=W?o*.458:o*(y?.894:1382/E);d=H(v,o*(y?.489:.5),f*.447,x,f*(n?.57:.607));const h=d.w/2+Math.min(o*.15,f*.29);z=O(w,o*.5,f*.447,h,o*.186,f*.224,f*.046)}else if(m<.75&&w.length>2){const x=o*.489,h=f*.299;d=H(v,x,0,o*.895,h);const M=Math.min(f*.284,o*.62),k=f*.036,C=f*.45-(d.h+k+M)/2;d.y=C;const G=Math.min(o*.806,M*1.65);z=L(w,{x:x-G/2,y:C+d.h+k,w:G,h:M},2,Math.min(o*.043,f*.026))}else{const x=o*.489,h=Math.max(10,Math.min(o*.032,f*.036)),M=o*(y?.895:.788),k=f*(y?.34:.422);d=H(v,x,0,M,k);const C=f*(y?.205:.158),G=o*(y?.86:.665),P=Math.max(45,f*.445-(d.h+h+C)/2);d.y=P,z=pt(w,{x:x-G/2,y:P+d.h+h,w:G,h:C},h)}const B=Math.max(.85,u*2);return p(d),t.forEach((x,h)=>{const M=e[h],k=e[h+1]-M,C=h?B/2:0,G=h+1===t.length?0:B/2;x({...d,x:d.x+M*d.w+C,w:k*d.w-C-G},[M,0,k,1])}),z.forEach((x,h)=>i[h](x)),[d,...z]}}function mt(a,s){const[r,...c]=a.ratios,l=s.preview&&s.id==="star-sea",p=c.length?a.ambientLight():void 0,n=a.surface(V(0),{dye:l?ot:"",highlight:0}),e=c.map((t,i)=>a.surface(V(i+1),{dye:A,highlight:i+1}));return(t,i)=>{const o=t/i;if(!c.length){const B=H(r,t/2,i/2,t,i);if(l&&B.h<i){const x=t/(i*r);return n({x:0,y:0,w:t,h:i},[(1-x)/2,0,x,1]),[{x:0,y:0,w:t,h:i}]}return n(B),[B]}p?.({x:0,y:0,w:t,h:i});const f=o<.96,m=o<.73?2:4,y=Math.min(t*.028,i*.023),u=Math.min(t*(f?.815:.566),i*1.11),g=Math.max(44,i*(m===2?.234:.126)),b=l&&o>=1.17,S=b?0:Math.max(45,i*.09),j=i<=540?57:o>1.15?111:92,v=Math.min(i-j,i*.853),w=i*(f?.049:.026),W=Math.max(44,v-S-g-w),d=H(r,t/2,0,t*(f?.985:.962),W);d.y=S+(b?0:(W-d.h)/2),n(d);const z=L(c,{x:(t-u)/2,y:d.y+d.h+w,w:u,h:g},m,y);return z.forEach((B,x)=>e[x](B)),[d,...z]}}function ut(a){const s=a.surface("theatre",{dye:at}),r=a.surface("cinema-floor",{dye:ct,reflectsScreen:!0}),c=a.ratios.map((p,n)=>{const e=a.surface("recess",{depth:5}),t=a.surface(V(n),{depth:4,dye:n?A:nt,highlight:n});return i=>{const o=Math.max(1,Math.min(i.w*.0267,i.h*.059));e({...$(i,o),h:i.h+o*2.75}),t(i)}}),l=a.surface("seat",{transparent:!0});return(p,n)=>{const[e,...t]=a.ratios,i=p/n,o=Math.max(0,Math.min(1,(1.77-i)/.92)),f=Math.round(n*707/R);s({x:0,y:0,w:p,h:f}),r({x:0,y:f,w:p,h:n-f},[.187*o,0,1-.374*o,1]);let m,y=[];const u=p/2,g=n*.429;if(!t.length)m=H(e,p*834/E,n*(.42+o*.033),p*(1122/E+.232*o),n*.531);else if(i>=1.18){m=H(e,u,g,p*.591,n*.522);const v=p*.402,w=p*.135,W=Math.min(w*.594,n*.173);y=O(t,u,g,v,w,W,n*.037)}else{const v=i<.81?2:4,w=n*(v===2?.214:.105),W=p*.815,d=n*.041;m=H(e,u,0,p*.881,n*(v===2?.282:.381)),m.y=g-(m.h+d+w)/2,y=L(t,{x:u-W/2,y:m.y+m.h+d,w:W,h:w},v,Math.min(p,n)*.037)}const b=[m,...y];b.forEach((v,w)=>c[w](v));const S=p*(616/E+.1*o),j=Math.min(n*187/R,S*.47);return l({x:p-S,y:n-j,w:S,h:j}),b}}function dt(a,s){const r=a.shadow(!0),c=a.surface(V(s),{depth:7,staticShadow:!0}),[l,p,n,e]=Array.from({length:4},()=>a.surface("walnut",{transparent:!0,depth:12,highlight:s}));return t=>{const i=Math.max(1.45,(s?.023:.016)*Math.min(t.w,t.h)),o=$(t,i);r(o),c(t);const f=12/676,m=12/782;return l({...o,h:i},[0,0,1,m]),p({...o,y:t.y+t.h,h:i},[0,1-m,1,m]),n({...t,x:o.x,w:i},[0,m,f,1-2*m]),e({...t,x:t.x+t.w,w:i},[1-f,m,f,1-2*m]),o}}function ht(a){const s=a.surface("stucco",{dye:I}),r=a.surface("honey-floor"),c=a.surface("casement",{dye:it}),l=a.surface("linen",{transparent:!0,bend:rt,dye:lt}),p=a.surface("shelf",{transparent:!0}),n=a.ratios.map((e,t)=>dt(a,t));return(e,t)=>{const i=e/t,o=Math.max(0,Math.min(1,(1.5-i)/.55)),f=i<1,m=Math.round(t*890/R),y=Math.min(1,i/1.27),u=Math.min(1-y,.18*o);s({x:0,y:0,w:e,h:m},[u,0,y,1]),r({x:0,y:m,w:e,h:t-m},[u,0,y,1]);const g=Math.min(t*339/R,e*.233),b=-g*o*.284;c({x:b+g*99/339,y:t*80/R,w:g*80/339,h:t*644/R}),l({x:b,y:0,w:g,h:t});const[S,...j]=a.ratios;let v,w=[];if(j.length)if(i>=1.08){const x=e*.551,h=t*.45;v=H(S,x,h,e*.374,Math.min(t*.651,(h-47)*1.92));const M=e*.126,k=Math.min(t*.195,M*1.18),C=v.w/2+Math.min(e*.117,t*.243);w=O(j,x,t*.41,C,M,k,t*.042)}else{const x=e*.533,h=t*.039,M=t*.121,k=e*.766;v=H(S,x,0,e*.656,t*.411),v.y=t*.427-(v.h+h+M)/2,w=L(j,{x:x-k/2,y:v.y+v.h+h,w:k,h:M},4,e*.037)}else{const x=e*(858/E-o*.013),h=t*(435.5/R-o*.043),M=f?.142:.047+o*.085,k=2*(h-t*M),C=e*(.557+.17*o),G=Math.min(C,k)*12/782;v=H(S,x,h,C-2*G,k-2*G)}const W=[v,...w],d=Math.min(e/E*(1+o),t/R),z=e-340*d,B=W.reduce((x,h)=>h.x+h.w<z?x:Math.max(x,h.y+h.h+t*.023),0);return p({x:z,y:Math.max(t*(.747+o*.023)-91*d,B),w:340*d,h:239*d}),W.map((x,h)=>n[h](x))}}const xt={"01":{make:ft,color:"#dfbe9b"},"02":{make:mt,color:"#0b1121"},"03":{make:ut,color:"#1b1114"},"04":{make:ht,color:"#e0c09e"}};async function gt(a,s,r=[]){const c=xt[a.room],l=[a,...r.slice(0,4)],p=await q(l),n=new tt(l,p,s,c.color);try{return n.layout=c.make(n,a),n}catch(e){throw n.dispose(),e}}export{gt as makeRoom};
