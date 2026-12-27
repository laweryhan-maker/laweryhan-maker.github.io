import{C as q,S as Q,O as F,V as P,T as U,B as X,P as K,a as N,b as Y,M as J}from"./three-D7tGcOMB.js";function z(n){return"cover-"+n}function Z(n){const t=document.createElement("canvas"),l=Number.isFinite(n.ratio)&&n.ratio>0?n.ratio:1;t.width=Math.max(1,Math.round(512*Math.min(l,1))),t.height=Math.max(1,Math.round(512/Math.max(1,l)));const e=t.getContext("2d");return e.fillStyle="#422e29",e.fillRect(0,0,t.width,t.height),e.fillStyle="#f6e5d0",e.textAlign="center",e.textBaseline="middle",e.font="italic 28px Georgia,serif",e.fillText("Image unavailable",t.width/2,t.height/2,t.width*.88),t}async function T(n,t,l=1/0){const e=new Image;e.decoding="async",e.src=n;try{await e.decode()}catch{if(t)return Z(t);throw new Error("Could not load "+n)}const r=l/Math.max(e.width,e.height);if(r>=1)return e;const a=document.createElement("canvas");a.width=Math.max(1,Math.round(e.width*r)),a.height=Math.max(1,Math.round(e.height*r));const c=a.getContext("2d");return c.imageSmoothingQuality="high",c.drawImage(e,0,0,a.width,a.height),a}async function tt(n,t){const l=await Promise.all([...t.map(async e=>[e,await T("./rooms/"+e+".webp")]),...n.map(async(e,r)=>{const a=r&&e.thumbnail?e.thumbnail:e.cover;return[z(r),await T(a,e,r?768:4096)]})]);return Object.fromEntries(l)}class et{constructor(t,l,e,r){this.works=t,this.images=l,this.webgl=e,this.scene.background=new q(r),this.camera.position.z=1e3,this.ratios=t.map((a,c)=>l[z(c)].width/l[z(c)].height),this.levels=t.map(()=>({value:0})),this.staticView.style.cssText="display:block;width:100%;height:100%;",this.staticView.role="img",this.staticView.setAttribute("aria-label",t.map(a=>a.alt).join(" · ")),this.ctx=e?null:this.staticView.getContext("2d")}works;images;webgl;scene=new Q;camera=new F(0,1,1,0,.1,1600);staticView=document.createElement("canvas");ratios;levels;ctx;textures=new Map;meshes=[];clock={value:0};viewport={value:new P(1,1)};areas=[];hovered="";layout;texture(t){let l=this.textures.get(t);return l||(l=new U(this.images[t]),l.needsUpdate=!0,this.textures.set(t,l)),l}ambientLight(){const t=document.createElement("canvas");t.width=5,t.height=4;const l=t.getContext("2d");l.imageSmoothingQuality="high",l.drawImage(this.images[z(0)],0,0,5,4);const e=document.createElement("canvas");e.width=256,e.height=192;const r=e.getContext("2d");r.fillStyle="#080e1f",r.fillRect(0,0,e.width,e.height),r.globalAlpha=.29,r.drawImage(t,0,0,e.width,e.height),r.globalAlpha=1;const a=r.createRadialGradient(128,65,36,128,65,153);return a.addColorStop(0,"rgba(11,17,33,0)"),a.addColorStop(1,"rgba(6,11,24,.92)"),r.fillStyle=a,r.fillRect(0,0,e.width,e.height),this.images["reflected-light"]=e,this.surface("reflected-light")}surface(t,l={}){const e=this.images[t],{depth:r,dye:a="",bend:c="",transparent:s=!1}=l,o=this.ctx;if(o)return(h,v=[0,0,1,1])=>{const[b,S,H,g]=v;o.save(),l.staticShadow&&(o.shadowColor="rgba(61, 26, 8, .53)",o.shadowBlur=h.h*.033,o.shadowOffsetY=h.h*.018),o.drawImage(e,b*e.width,S*e.height,H*e.width,g*e.height,h.x,h.y,h.w,h.h),o.restore()};const m=r?new X(1,1,r):new K(1,1,c?32:1,c?48:1),i=new P,p=new N,f=new Y({uniforms:{clock:this.clock,imageMap:{value:this.texture(t)},projectionMap:{value:l.reflectsScreen?this.texture(z(0)):null},lightLevel:this.levels[l.highlight??-1]??{value:0},extent:{value:i},source:{value:p},viewport:this.viewport},transparent:s,depthWrite:!s,vertexShader:`
        uniform float clock;
        varying vec2 coord;
        void main() {
          coord = vec2(uv.x, 1. - uv.y);
          vec3 vertex = position;
          ${c}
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
          ${a}
          if (lightLevel > 0.) {
            vec2 inset = min(coord, 1. - coord) * extent;
            float edgeLight = 1. - smoothstep(.6, 1.7, min(inset.x, inset.y));
            pigment.rgb = mix(pigment.rgb, vec3(1., .9, .72), lightLevel * (.048 + .57 * edgeLight));
          }
          gl_FragColor = pigment;
        }
      `}),y=new J(m,f);return y.name=t,y.renderOrder=this.meshes.length,this.meshes.push(y),this.scene.add(y),(h,v=[0,0,1,1])=>{i.set(h.w,h.h),p.set(...v),y.position.set(h.x+h.w/2,this.camera.top-h.y-h.h/2,y.renderOrder*20),y.scale.set(h.w,h.h,1)}}shadow(t=!1){if(!this.webgl)return()=>{};const l=this.surface(z(0),{transparent:!0,dye:`
        float spread = source.x;
        vec2 center = (coord - .5) * extent;
        vec2 halfSize = extent * .5 - spread;
        vec2 light = vec2(${t?".238":"-.046"}, .286);
        vec2 diffuse = abs(center - light * spread) - halfSize;
        vec2 contact = abs(center - light * spread * .22) - halfSize;
        float d = length(max(diffuse, vec2(0.))) / spread;
        float c = length(max(contact, vec2(0.))) / spread;
        float alpha = .235 * exp(-d*d*7.5) + .174 * exp(-c*c*160.);
        pigment = vec4(.365, .141, .045, alpha);
      `});return({x:e,y:r,w:a,h:c})=>{const s=Math.max(9,Math.min(a,c)*(t?.069:.092));l({x:e-s,y:r-s,w:a+s*2,h:c+s*2},[s,0,0,0])}}resize(t,l){const{camera:e,ctx:r,staticView:a}=this;if(e.right=t,e.top=l,e.updateProjectionMatrix(),this.viewport.value.set(t,l),r){const s=Math.min(window.devicePixelRatio,2);a.width=Math.round(t*s),a.height=Math.round(l*s),r.scale(s,s),r.imageSmoothingQuality="high",r.fillStyle="#"+this.scene.background.getHexString(),r.fillRect(0,0,t,l)}if(this.areas=this.layout(t,l).map((s,o)=>{const m=Math.max(44,s.w),i=Math.max(44,s.h);return{id:this.works[o].id,x:s.x+(s.w-m)/2,y:s.y+(s.h-i)/2,w:m,h:i}}),r&&t<l&&this.works.length===1&&this.works[0].id==="star-sea"&&this.works[0].preview){const s=r.createLinearGradient(0,0,0,l);s.addColorStop(0,"rgba(7, 13, 32, .72)"),s.addColorStop(.18,"transparent"),s.addColorStop(.81,"transparent"),s.addColorStop(1,"rgba(7, 13, 32, .82)"),r.fillStyle=s,r.fillRect(0,0,t,l)}const c=this.areas.find(s=>s.id===this.hovered);r&&c&&(r.strokeStyle="rgba(252, 227, 196, .88)",r.lineWidth=2,r.strokeRect(c.x,c.y,c.w,c.h))}targets(){return this.areas}update(t,l,e){const r=t-this.clock.value;this.clock.value=t,this.ctx&&this.hovered!==e&&(this.hovered=e,this.resize(this.camera.right,this.camera.top));const a=r>0?1-Math.exp(-r*13):1;this.levels.forEach((c,s)=>{const o=this.works[s].id===e?1:0;c.value+=(o-c.value)*a})}dispose(){for(const t of this.meshes)t.geometry.dispose(),t.material.dispose();this.scene.clear(),this.meshes.length=0;for(const t of this.textures.values())t.dispose();this.textures.clear(),this.staticView.width=this.staticView.height=1}}const ot=`
  float branch = smoothstep(.28, .78, coord.y);
  float pulse = .7 * sin(.72 * clock) + .3 * sin(1.33 * clock + .82);
  vec2 shadow = coord;
  shadow.x -= (.005 + .013 * coord.x) * pulse;
  shadow.y += .006 * sin(.8 * clock - 1.4 * branch) * (.5 + coord.x);
  pigment = paint(shadow);
`,L=`
  float shaft = smoothstep(.68, .87, pigment.r) * (1. - smoothstep(.0, .63, coord.x));
  pigment.rgb *= 1. + shaft * .026 * sin(clock * .57 + coord.x * 4. + coord.y * 2.5);
`,st=`
  if (coord.x > .61 && coord.y > .58) {
    float wave = sin(327. * coord.y + clock * 2. + coord.x * 3.)
               + sin(179. * coord.y - clock * 1.38);
    float shine = smoothstep(.67, .98, coord.y) * smoothstep(.7, 1.8, wave);
    pigment.rgb += shine * vec3(.081, .076, .067);
  }
`,A=`
  vec2 dist = min(coord, 1. - coord) * extent;
  float edge = min(dist.x, dist.y);
  float sun = 1. - smoothstep(0., 1.6, edge);
  pigment.rgb = mix(pigment.rgb, vec3(.95, .78, .57), .55 * sun);
  float sill = smoothstep(.65, 1.15, coord.y);
  pigment.rgb *= 1. - sill * .57 * sun;
`,nt=`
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
`,at=`
  float projector = .68 * sin(clock * .61) + .32 * sin(clock * 1.28 - .3);
  pigment.rgb *= 1. + vec3(.005, .008, .012) * projector;
`,D=`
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
`,rt=`
  float narrow = 1. - smoothstep(.55, 1.52, viewport.x / viewport.y);
  vec2 offset = (coord - vec2(.5, .61)) * vec2(1.4, 3.2);
  float glow = exp(-dot(offset, offset));
  pigment.rgb += glow * narrow * vec3(.023, .035, .097) * (1. + .099 * sin(.61 * clock));
`,it=`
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
`,mt=`
  float wave = sin(176. * coord.y + clock * 1.6 + 3.5 * coord.x);
  float water = smoothstep(.635, .723, coord.y) * (1. - smoothstep(.94, .97, coord.y));
  pigment.rgb += .054 * water * smoothstep(.35, 1., wave);
`,V=1672,E=941;function W(n,t,l,e,r){const a=Math.min(e,r*n),c=a/n;return{x:t-a/2,y:l-c/2,w:a,h:c}}function $(n,t){return{x:n.x-t,y:n.y-t,w:n.w+2*t,h:n.h+2*t}}function I(n,t,l,e){const r=Math.ceil(n.length/l),a=(t.h-e*(r-1))/r,c=(t.w-e*(l-1))/l;return n.map((s,o)=>{const m=Math.floor(o/l),i=Math.min(n.length-m*l,l),p=t.x+t.w/2+(o%l-(i-1)/2)*(c+e),f=t.y+a/2+m*(a+e);return W(s,p,f,c,a)})}function _(n,t,l,e,r,a,c){const s=Math.ceil(n.length/2),o=(m,i)=>{if(!m.length)return[];const p=m.length*a+(m.length-1)*c;return I(m,{x:t+i-r/2,y:l-p/2,w:r,h:p},1,c)};return[...o(n.slice(0,s),-e),...o(n.slice(s),e)]}function pt(n,t,l){const e=t.w-l*(n.length-1),r=s=>n.reduce((o,m)=>o+Math.max(44,s*m),0);let a=t.h;if(r(a)>e){let s=0,o=a;for(let m=0;m<12;m++){const i=(o+s)/2;r(i)>e?o=i:s=i}a=s}let c=t.x+(t.w-r(a)-l*(n.length-1))/2;return n.map(s=>{const o=Math.max(44,a*s),m=W(s,c+o/2,t.y+t.h/2,o,a);return c+=l+o,m})}function ft(n){const t=n.surface("plaster",{dye:L}),l=n.surface("jamb",{dye:st}),e=n.surface("oak",{dye:L}),r=n.surface("fronds",{dye:ot,transparent:!0}),a=n.shadow(),c=n.works[0].triptych??n.ratios[0]>=2.2,s=c?[0,456/1380,921/1380,1]:[0,1],o=s.slice(1).map(()=>n.surface(z(0),{highlight:0,depth:6,dye:A,staticShadow:!0})),m=n.ratios.slice(1).map((i,p)=>{const f=n.shadow(),y=n.surface(z(p+1),{depth:5,dye:A,staticShadow:!0,highlight:p+1});return h=>{f(h),y(h)}});return(i,p)=>{const f=i/p,y=f<1,h=Math.min(i/V,p/E),v=Math.round(p*749/E),b=Math.round(i*46/V),S=Math.min(1,(i-b)/v*(749/1626)*1.16),H=Math.min(1,f/1.21);t({x:0,y:0,w:i-b,h:v},[0,0,S,1]),l({x:i-b,y:0,w:b,h:v}),e({x:0,y:v,w:i,h:p-v},[0,0,H,1]),r({x:0,y:0,w:Math.min(i*.34,192*p/E),h:v});const[g,...w]=n.ratios,C=w.length&&!y&&g<1.72;let u,R;if(!w.length||C){const x=C?i*.458:i*(y?.894:1382/V);u=W(g,i*(y?.489:.5),p*.447,x,p*(c?.57:.607));const d=u.w/2+Math.min(i*.15,p*.29);R=_(w,i*.5,p*.447,d,i*.186,p*.224,p*.046)}else if(f<.75&&w.length>2){const x=i*.489,d=p*.299;u=W(g,x,0,i*.895,d);const M=Math.min(p*.284,i*.62),k=p*.036,j=p*.45-(u.h+k+M)/2;u.y=j;const G=Math.min(i*.806,M*1.65);R=I(w,{x:x-G/2,y:j+u.h+k,w:G,h:M},2,Math.min(i*.043,p*.026))}else{const x=i*.489,d=Math.max(10,Math.min(i*.032,p*.036)),M=i*(y?.895:.788),k=p*(y?.34:.422);u=W(g,x,0,M,k);const j=p*(y?.205:.158),G=i*(y?.86:.665),O=Math.max(45,p*.445-(u.h+d+j)/2);u.y=O,R=pt(w,{x:x-G/2,y:O+u.h+d,w:G,h:j},d)}const B=Math.max(.85,h*2);return a(u),o.forEach((x,d)=>{const M=s[d],k=s[d+1]-M,j=d?B/2:0,G=d+1===o.length?0:B/2;x({...u,x:u.x+M*u.w+j,w:k*u.w-j-G},[M,0,k,1])}),R.forEach((x,d)=>m[d](x)),[u,...R]}}function ht(n,t){const[l,...e]=n.ratios,r=t.preview&&t.id==="star-sea",a=e.length?n.ambientLight():void 0,c=n.surface(z(0),{dye:r?nt:"",highlight:0}),s=e.map((o,m)=>n.surface(z(m+1),{dye:D,highlight:m+1}));return(o,m)=>{const i=o/m;if(!e.length){const B=W(l,o/2,m/2,o,m);if(r&&B.h<m){const x=o/(m*l);return c({x:0,y:0,w:o,h:m},[(1-x)/2,0,x,1]),[{x:0,y:0,w:o,h:m}]}return c(B),[B]}a?.({x:0,y:0,w:o,h:m});const p=i<.96,f=i<.73?2:4,y=Math.min(o*.028,m*.023),h=Math.min(o*(p?.815:.566),m*1.11),v=Math.max(44,m*(f===2?.234:.126)),b=r&&i>=1.17,S=b?0:Math.max(45,m*.09),H=m<=540?57:i>1.15?111:92,g=Math.min(m-H,m*.853),w=m*(p?.049:.026),C=Math.max(44,g-S-v-w),u=W(l,o/2,0,o*(p?.985:.962),C);u.y=S+(b?0:(C-u.h)/2),c(u);const R=I(e,{x:(o-h)/2,y:u.y+u.h+w,w:h,h:v},f,y);return R.forEach((B,x)=>s[x](B)),[u,...R]}}function ut(n){const t=n.surface("theatre",{dye:rt}),l=n.surface("cinema-floor",{dye:ct,reflectsScreen:!0}),e=n.ratios.map((a,c)=>{const s=n.surface("recess",{depth:5}),o=n.surface(z(c),{depth:4,dye:c?D:at,highlight:c});return m=>{const i=Math.max(1,Math.min(m.w*.0267,m.h*.059));s({...$(m,i),h:m.h+i*2.75}),o(m)}}),r=n.surface("seat",{transparent:!0});return(a,c)=>{const[s,...o]=n.ratios,m=a/c,i=Math.max(0,Math.min(1,(1.77-m)/.92)),p=Math.round(c*707/E);t({x:0,y:0,w:a,h:p}),l({x:0,y:p,w:a,h:c-p},[.187*i,0,1-.374*i,1]);let f,y=[];const h=a/2,v=c*.429;if(!o.length)f=W(s,a*834/V,c*(.42+i*.033),a*(1122/V+.232*i),c*.531);else if(m>=1.18){f=W(s,h,v,a*.591,c*.522);const g=a*.402,w=a*.135,C=Math.min(w*.594,c*.173);y=_(o,h,v,g,w,C,c*.037)}else{const g=m<.81?2:4,w=c*(g===2?.214:.105),C=a*.815,u=c*.041;f=W(s,h,0,a*.881,c*(g===2?.282:.381)),f.y=v-(f.h+u+w)/2,y=I(o,{x:h-C/2,y:f.y+f.h+u,w:C,h:w},g,Math.min(a,c)*.037)}const b=[f,...y];b.forEach((g,w)=>e[w](g));const S=a*(616/V+.1*i),H=Math.min(c*187/E,S*.47);return r({x:a-S,y:c-H,w:S,h:H}),b}}function dt(n,t){const l=n.shadow(!0),e=n.surface(z(t),{depth:7,staticShadow:!0}),[r,a,c,s]=Array.from({length:4},()=>n.surface("walnut",{transparent:!0,depth:12,highlight:t}));return o=>{const m=Math.max(1.45,(t?.023:.016)*Math.min(o.w,o.h)),i=$(o,m);l(i),e(o);const p=12/676,f=12/782;return r({...i,h:m},[0,0,1,f]),a({...i,y:o.y+o.h,h:m},[0,1-f,1,f]),c({...o,x:i.x,w:m},[0,f,p,1-2*f]),s({...o,x:o.x+o.w,w:m},[1-p,f,p,1-2*f]),i}}function xt(n){const t=n.surface("stucco",{dye:L}),l=n.surface("honey-floor"),e=n.surface("casement",{dye:mt}),r=n.surface("linen",{transparent:!0,bend:it,dye:lt}),a=n.surface("shelf",{transparent:!0}),c=n.ratios.map((s,o)=>dt(n,o));return(s,o)=>{const m=s/o,i=Math.max(0,Math.min(1,(1.5-m)/.55)),p=m<1,f=Math.round(o*890/E),y=Math.min(1,m/1.27),h=Math.min(1-y,.18*i);t({x:0,y:0,w:s,h:f},[h,0,y,1]),l({x:0,y:f,w:s,h:o-f},[h,0,y,1]);const v=Math.min(o*339/E,s*.233),b=-v*i*.284;e({x:b+v*99/339,y:o*80/E,w:v*80/339,h:o*644/E}),r({x:b,y:0,w:v,h:o});const[S,...H]=n.ratios;let g,w=[];if(H.length)if(m>=1.08){const x=s*.551,d=o*.45;g=W(S,x,d,s*.374,Math.min(o*.651,(d-47)*1.92));const M=s*.126,k=Math.min(o*.195,M*1.18),j=g.w/2+Math.min(s*.117,o*.243);w=_(H,x,o*.41,j,M,k,o*.042)}else{const x=s*.533,d=o*.039,M=o*.121,k=s*.766;g=W(S,x,0,s*.656,o*.411),g.y=o*.427-(g.h+d+M)/2,w=I(H,{x:x-k/2,y:g.y+g.h+d,w:k,h:M},4,s*.037)}else{const x=s*(858/V-i*.013),d=o*(435.5/E-i*.043),M=p?.142:.047+i*.085,k=2*(d-o*M),j=s*(.557+.17*i),G=Math.min(j,k)*12/782;g=W(S,x,d,j-2*G,k-2*G)}const C=[g,...w],u=Math.min(s/V*(1+i),o/E),R=s-340*u,B=C.reduce((x,d)=>d.x+d.w<R?x:Math.max(x,d.y+d.h+o*.023),0);return a({x:R,y:Math.max(o*(.747+i*.023)-91*u,B),w:340*u,h:239*u}),C.map((x,d)=>c[d](x))}}const yt={"01":{make:ft,color:"#dfbe9b",textures:["plaster","oak","fronds","jamb"]},"02":{make:ht,color:"#0b1121",textures:[]},"03":{make:ut,color:"#1b1114",textures:["theatre","cinema-floor","recess","seat"]},"04":{make:xt,color:"#e0c09e",textures:["stucco","honey-floor","walnut","linen","casement","shelf"]}};async function vt(n,t,l=[]){const e=yt[n.room],r=[n,...l.slice(0,4)],a=await tt(r,e.textures),c=new et(r,a,t,e.color);return c.layout=e.make(c,n),c}export{vt as makeRoom};
