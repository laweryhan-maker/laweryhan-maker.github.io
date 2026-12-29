import * as THREE from '../vendor/three.module.min.js';
import {randomSequence} from './weather.js';

const left = 392;
const width = 1280;
const height = 941;

const summitVertex = `
  uniform sampler2D fields;
  uniform sampler2D deposits;
  uniform float inhale;
  uniform vec2 look;
  uniform vec3 touch;
  uniform vec3 hover;
  varying vec2 garmentUv;
  varying vec3 surface;
  varying float compression;

  void main() {
    garmentUv = uv;
    vec2 p = vec2(392. + uv.x * 1280., (1. - uv.y) * 941.);
    vec2 ice = texture2D(fields, uv).rg;
    vec2 track = texture2D(deposits, uv).rg;
    vec2 arm = (p - vec2(772.,760.)) / vec2(300.,264.);
    vec2 face = (p - vec2(1325.,308.)) / vec2(336.,292.);
    float shoulder = exp(-dot(arm,arm));
    float hood = exp(-dot(face,face));
    float fold = cos(p.x * .019 + p.y * .057 + 3.4 * sin(.01 * p.x));
    float profile = 30. * shoulder + 19. * hood + ice.r * fold * 3.;
    float rim = smoothstep(0.,45., min(min(p.y,941. - p.y),1672. - p.x));
    vec2 offset = (p - touch.xy) / 49.;
    float pressure = touch.z * exp(-dot(offset,offset)) * ice.r;
    float loss = track.r * ice.g - track.g * ice.r;
    // Press loose crystals without writing to the persistent depth field.
    vec2 tip = (p - hover.xy) / vec2(33., 28.);
    compression = hover.z * exp(-dot(tip, tip)) * ice.r * clamp(ice.g - loss, 0., 1.);
    pressure += .69 * compression;
    float lift = inhale * (.54 + 2.7 * shoulder + .48 * hood);
    vec3 v = position;
    v.z += profile + lift + 5. * (ice.g - loss) - pressure * 7.;
    v.xy += rim * (look * (1.2 + profile * .076) + vec2(-.51,1.) * lift
                 + vec2(1.3,-2.3) * loss + vec2(.4,-1.6) * pressure);
    surface = v;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(v, 1.);
  }`;

const summitFragment = `
  uniform sampler2D shell;
  uniform sampler2D under;
  uniform sampler2D crystals;
  uniform sampler2D fields;
  uniform sampler2D deposits;
  uniform vec2 look;
  varying vec2 garmentUv;
  varying vec3 surface;
  varying float compression;

  float grain(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * vec3(.1031,.103,.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  void main() {
    vec2 uv = garmentUv;
    vec3 mask = texture2D(fields, uv).rgb;
    // Confine the reflected mountain's motion to the interior of the lens.
    vec4 printColor = texture2D(shell, uv + mask.b * look * vec2(.005,-.004));
    if (printColor.a < .002) discard;
    vec2 resolution = vec2(1280.,941.);
    vec2 pixel = uv * resolution;
    float sparkle = grain(floor(pixel));
    vec3 crystal = texture2D(crystals, pixel / 203.).rgb;
    vec2 rough = (crystal.rg - .5) * 19. + sparkle - .5;
    float size = .86 * crystal.b + .14 * sparkle;
    vec2 snow = texture2D(deposits, uv + rough / resolution).rg;
    // Refilling crystals first take hold against the sheltered edge of the cut.
    float deficit = snow.r - (.18 + .38 * snow.r) * (size - .5) - .1 * (mask.g - .5);
    float bare = smoothstep(.16, .72, deficit) * mask.r;
    float pile = smoothstep(.08, .78, snow.g - .39 * size) * mask.r;
    float trapped = smoothstep(.73,.98, size + .16 * (crystal.g - .5)) * mask.g;
    bare *= 1. - trapped * .91;
    float lip = bare * (1. - bare);
    vec3 raw = texture2D(under, uv).rgb;
    vec3 n = normalize(cross(dFdx(surface), dFdy(surface)));
    vec3 light = normalize(vec3(-.43 + .12 * look.x, .62, 1.));
    float gloss = pow(max(0., dot(n,light)), 7.);
    vec3 exposed = raw * (.88 + .14 * gloss - 1.42 * lip - .27 * pile);
    vec3 result = mix(printColor.rgb, exposed, bare);
    vec3 powder = vec3(.99,.885,.846) * (.45 + .29 * crystal.r + .24 * sparkle + .22 * gloss);
    result = mix(result, powder, pile * .82);
    result += vec3(.98,.86,.75) * .027 * gloss * mask.g * (1.-bare);
    result *= 1. - compression * mask.r * (.13 + .18 * size);
    vec2 sun = (pixel - vec2(1023.,682.)) / vec2(88.,36.) - .46 * look;
    result += vec3(.11,.091,.082) * exp(-dot(sun,sun)) * mask.b;
    gl_FragColor = vec4(result, printColor.a);
    #include <colorspace_fragment>
  }`;

// One rolling bank of exhaled vapor. Each parcel rises after leaving the mask.
function makeBreath(group, mist) {
  const count = 12;
  const geometry = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry());
  const parcels = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4);
  geometry.setAttribute('parcel', parcels);
  geometry.instanceCount = count;
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: {cloud: {value: mist}},
    vertexShader: `
      attribute vec4 parcel;
      varying vec2 tex;
      varying float density;
      void main(){
        tex = uv;
        density = parcel.w;
        vec2 offset = position.xy * vec2(1.44,.86) * parcel.z;
        float a = float(gl_InstanceID) * 2.87 + .004 * parcel.z;
        offset = mat2(cos(a),sin(a),-sin(a),cos(a)) * offset;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(parcel.xy + offset, 77., 1.);
      }`,
    fragmentShader: `
      uniform sampler2D cloud;
      varying vec2 tex;
      varying float density;
      void main() {
        float weight = texture2D(cloud, tex).r;
        gl_FragColor = vec4(.96,.92,.9,weight*density);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  group.add(mesh);
  return (phase, motion) => {
    mesh.visible = phase < 2.35;
    for (let i = 0; i < count; i++) {
      const age = Math.max(0, Math.min(1, (phase - .08 - .071 * i) / 1.47));
      const drift = (305 + 51 * Math.sin(i * 2)) * age ** .85;
      const x = 1252 - drift + 18 * Math.sin(i * 3.72 + age);
      const y = 403 + (128 + 44 * Math.cos(i * 1.2)) * age + 14 * Math.sin(i * 2.61 - age);
      const width = 67 + 190 * age;
      const opacity = Math.min(1, age * 3.8) * (1 - age) ** 1.6;
      parcels.setXYZW(i, x, y, width, opacity * .42 * motion);
    }
    parcels.needsUpdate = true;
  };
}

// Wind lifts pinches of snow off the contact point. Heavier clumps slip down
// the sleeve while their smaller neighbors are carried farther downwind.
function makeFragments(group, mobile) {
  const random = randomSequence(5600);
  const count = mobile ? 144 : 320;
  const particles = Array.from({length: count}, () => ({life: 0}));
  const geometry = new THREE.IcosahedronGeometry(1);
  const mesh = new THREE.InstancedMesh(geometry, new THREE.ShaderMaterial({
    vertexShader: `
      varying float facet;
      void main(){
        vec3 normalWS = normalize(mat3(instanceMatrix) * normal);
        facet = .65 + .32 * dot(normalWS, vec3(-.41,.7,.56));
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying float facet;
      void main(){
        gl_FragColor = vec4(vec3(1., .96, .93) * facet, .92);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false
  }), count);
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.count = 0;
  group.add(mesh);
  let next = 0;
  const transform = new THREE.Object3D();
  function emit(x, y, dx, dy, r, strength = 1) {
    const particle = particles[next];
    next = (next + 1) % count;
    const size = .63 + random() ** 2.8 * 3.62;
    const force = .45 + .72 * random();
    const side = (random() - .5) * r;
    particle.x = x - dy * side;
    particle.y = y + dx * side;
    particle.size = size * strength;
    particle.vx = (dx * 125 * force + (random() - .63) * 206) * strength;
    particle.vy = (dy * 112 * force - random() * 204) * strength;
    particle.life = (.36 + random() * .73) * strength;
    particle.spin = (random() - .5) * 15;
  }

  function advance(dt) {
    let visible = 0;
    for (const p of particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vy += (530 + p.size * 45) * dt;
      p.vx -= (65 / p.size + p.vx) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life <= 0 || p.y > height + 10) continue;
      const size = p.size * Math.min(1, 3.2 * p.life);
      transform.position.set(p.x, height - p.y, 78);
      transform.rotation.set(p.spin, p.life * p.spin, p.life * 7);
      transform.scale.set(size, size * .64, size * 1.13);
      transform.updateMatrix();
      mesh.setMatrixAt(visible++, transform.matrix);
    }
    mesh.count = visible;
    mesh.instanceMatrix.needsUpdate = visible > 0;
  }
  return {emit, advance};
}

// Orthographic projection permits one-to-one inverse mapping to garment UV.
// The field's red channel is the contact mask, green is initial coverage.
// R and G in the live RG texture store displaced depth and the raised bank.
function makeSnowpack(fields, fragments, touch, hover) {
  const canvas = document.createElement('canvas');
  const cols = 320, rows = 235;
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(fields.image, 0, 0, cols, rows);
  const field = ctx.getImageData(0, 0, cols, rows).data;
  const cells = cols * rows;
  const depth = new Uint8Array(cells * 2);
  const deposits = new THREE.DataTexture(depth, cols, rows, THREE.RGFormat);
  deposits.flipY = true;
  deposits.magFilter = deposits.minFilter = THREE.LinearFilter;
  deposits.needsUpdate = true;
  const active = new Uint32Array(cells);
  const cleared = new Float32Array(cells);
  const rim = new Float32Array(cells);
  const age = new Float32Array(cells);
  const rand = randomSequence(2840);
  let touched = 0;
  let prev = null;
  let hovering = false;
  let scatterPoint = null;

  function cellAt(x, y) {
    return Math.floor((x - left) * cols / width) + cols * Math.floor(y * rows / height);
  }

  function hit(x, y) {
    if (x < left || x >= left + width || y < 0 || y >= height) return false;
    return field[cellAt(x, y) * 4] > 180;
  }

  function clearPreview() {
    hovering = false;
    scatterPoint = null;
  }

  function preview(x, y) {
    if (!hit(x, y)) {
      clearPreview();
      return false;
    }
    hover.set(x, y, hover.z);
    hovering = true;
    return true;
  }

  function previewPressure(dt, reduced) {
    hover.z += (Number(hovering) - hover.z) * (1 - Math.exp(-dt * 18));
    if (!hovering || reduced || hover.z < .78) return;
    const {x, y} = hover;
    if (scatterPoint && Math.hypot(x - scatterPoint.x, y - scatterPoint.y) < 56) return;
    const i = cellAt(x, y);
    const loose = field[i * 4 + 1] * (1 - depth[i * 2] / 255) + depth[i * 2 + 1];
    if (loose < 95) return;
    scatterPoint = {x, y};
    for (let j = 0; j < 6; j++) fragments.emit(x, y, -.6, .8, 32, .62);
  }

  function carve(x, y, radius, pressure) {
    const cx = (x - left) * cols / width;
    const cy = y * rows / height;
    const size = radius * cols / width;
    const reach = size * 1.26;
    let removed = 0;
    for (let j = Math.max(0, Math.floor(cy - reach)); j < rows && j < cy + reach; j++) {
      for (let i = Math.max(0, Math.floor(cx - reach)); i < cols && i < cx + reach; i++) {
        const id = i + j * cols;
        if (field[id * 4] < 49) continue;
        const mass = field[id * 4 + 1] / 255;
        const dx = i + .5 - cx;
        const dy = j + .5 - cy;
        const radial = Math.sqrt(dx * dx + dy * dy) / size;
        if (radial >= 1.25) continue;
        if (cleared[id] === 0 && rim[id] === 0) {
          active[touched++] = id;
        } else if (age[id] > 2.6) {
          cleared[id] = depth[id * 2] / 255;
          rim[id] = depth[id * 2 + 1] / 255;
        }
        const amount = pressure * Math.min(1, Math.max(0, (1.03 - radial) * 3.5));
        removed += mass * Math.max(0, amount - cleared[id]);
        cleared[id] = Math.max(amount, cleared[id]);
        const bank = pressure * Math.max(0, 1 - Math.abs(radial - 1.04) / .21);
        rim[id] = Math.max(rim[id], bank * (.54 + .5 * mass)) * (1 - cleared[id]);
        age[id] = 0;
      }
    }
    return removed;
  }

  function brush(x, y, radius = 57, pressure = 1) {
    clearPreview();
    if (!hit(x, y)) {
      prev = null;
      return 0;
    }
    // The route parts only loose powder, leaving denser snow for a finger.
    const trail = pressure < 1;
    if (prev && prev.trail !== trail) prev = null;
    const dx = prev ? x - prev.x : 0;
    const dy = prev ? y - prev.y : 0;
    const distance = Math.hypot(dx, dy);
    const r = Math.max(12, Math.min(145, radius));
    const steps = Math.max(1, Math.ceil(distance / (r * .23)));
    let removed = 0;
    for (let i = 1; i <= steps; i++) {
      const sx = x - dx * (1 - i / steps);
      const sy = y - dy * (1 - i / steps);
      if (!hit(sx, sy)) continue;
      const displaced = carve(sx, sy, r, pressure);
      removed += displaced;
      const count = Math.min(24, Math.floor(displaced * .13 + rand()));
      const norm = distance || 1;
      for (let n = 0; n < count; n++) {
        fragments.emit(sx, sy, dx / norm, dy / norm, r);
      }
    }
    touch.set(x, y, pressure);
    // Normalise by swept area so equal paths sound alike at different input rates.
    // The linear brush edge spans .744–1.03 radii, centred at .887.
    const effectiveRadius = .887 * r * cols / width;
    const area = prev ? 2 * effectiveRadius * Math.max(.3, distance * cols / width)
                      : Math.PI * effectiveRadius ** 2;
    const powder = Math.sqrt(Math.min(1, removed / area));
    const rub = prev ? Math.min(1, distance / 3) : 1;
    prev = {x, y, trail};
    return .14 * rub + .86 * powder;
  }

  function advance(dt, reduced) {
    previewPressure(dt, reduced);
    touch.z *= Math.exp(-dt * 8);
    let changed = false;
    let n = 0;
    for (let k = 0; k < touched; k++) {
      const index = active[k];
      const patch = index * 2;
      age[index] += dt;
      const snow = field[index * 4 + 1] / 255;
      const exposure = .72 + .28 * snow;
      // Swept areas stay readable before powder winds in from the ridge.
      const fill = Math.min(1, Math.max(0, age[index] - 2.6) * exposure / 5.25);
      const cut = Math.round(cleared[index] * (1 - fill) * 255);
      const pile = Math.round(rim[index] * (1 - fill) ** 2 * 255);
      if (depth[patch] !== cut || depth[patch + 1] !== pile) {
        depth[patch] = cut;
        depth[patch + 1] = pile;
        changed = true;
      }
      if (cut + pile > 0) active[n++] = index;
      else cleared[index] = rim[index] = 0;
    }
    touched = n;
    if (changed) deposits.needsUpdate = true;
  }
  return {hit, preview, clearPreview, brush, end() {prev = null;}, deposits, advance};
}

export async function createSnow({scene, load, mobile}) {
  const [landscape, shell, under, crown, mist, fields, crystals] = await Promise.all([
    'snow-bg.webp', 'snow-shell.webp', 'snow-weave.webp', 'snow-crown.webp',
    'snow-mist.webp', 'snow-fields.png', 'snow-grain.webp'
  ].map(file => load(file)));
  crystals.wrapS = crystals.wrapT = THREE.RepeatWrapping;
  fields.colorSpace = mist.colorSpace = crystals.colorSpace = THREE.NoColorSpace;
  fields.needsUpdate = mist.needsUpdate = crystals.needsUpdate = true;
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(1672, height),
    new THREE.MeshBasicMaterial({map: landscape}));
  bg.position.set(836, height / 2, 0);
  const fg = new THREE.Group();
  scene.add(bg, fg);

  const touch = new THREE.Vector3();
  const hover = new THREE.Vector3();
  const look = new THREE.Vector2();
  const inhale = {value: 0};
  const fragments = makeFragments(fg, mobile);
  const snowpack = makeSnowpack(fields, fragments, touch, hover);
  const fabric = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height, mobile ? 96 : 160, mobile ? 72 : 118),
    new THREE.ShaderMaterial({
      uniforms: {
        shell: {value: shell}, under: {value: under}, fields: {value: fields},
        crystals: {value: crystals},
        deposits: {value: snowpack.deposits}, inhale, look: {value: look},
        touch: {value: touch}, hover: {value: hover}
      },
      vertexShader: summitVertex,
      fragmentShader: summitFragment,
      transparent: true, depthWrite: false
    }));
  fabric.position.set(left + width / 2, height / 2, 28);
  fabric.renderOrder = 3;
  const extension = new THREE.Mesh(new THREE.PlaneGeometry(792, 510),
    new THREE.MeshBasicMaterial({map: crown, transparent: true, depthWrite: false}));
  extension.position.set(1276, height + 255, 24);
  extension.renderOrder = 2;
  fg.add(extension, fabric);
  const breath = makeBreath(fg, mist);
  let clock = 0;
  let lastContact = null;
  let nextGust = 0;

  // Only airborne grains catch the passing light. Leave the snowpack,
  // recent brush strokes and the pointer's contact preview untouched.
  function guideContact(x,y,power) {
    if(clock<nextGust||power<.22)return;
    nextGust=clock+.125;
    for(let i=0;i<4;i++)fragments.emit(x,y,-.45,-.65,24,.44+.35*power);
  }

  function trailContact(x,y,power) {
    if(power<=0)return 0;
    const distance=lastContact?Math.hypot(x-lastContact.x,y-lastContact.y):Infinity;
    const separated=!lastContact||clock-lastContact.time>.15||distance>110;
    if(separated)snowpack.end();
    if(snowpack.hit(x,y)){
      lastContact={x,y,time:clock};
      return snowpack.brush(x,y,15+11*power,.17+.31*power)*.54;
    }
    snowpack.end();
    // The ridge continues beyond the coat. Scatter small loose grains
    // there without ever engraving a stroke into the face or the sky.
    if(separated||distance>11){
      const drift=separated?0:THREE.MathUtils.clamp((x-lastContact.x)/18,-.84,.84);
      for(let i=0;i<3+4*power;i++){
        fragments.emit(x,y,drift,-.45,23,.54+.37*power);
      }
      lastContact={x,y,time:clock};
      return .16*power;
    }
    return 0;
  }

  function update({dt, time, px, py, reduced, progress=3}) {
    clock=time;
    const phase = time % 4;
    const motion = reduced ? 0 : 1;
    look.set(-px * motion, py * motion);
    inhale.value = Math.cos(phase * Math.PI * .5) * motion;
    const calm=THREE.MathUtils.smoothstep(progress,3,3.78);
    snowpack.advance(dt*(1-.75*calm), reduced);
    fragments.advance(dt);
    breath(phase, reduced ? .45 : 1);
  }
  return {bg, fg, update, trailContact, guideContact, hit: snowpack.hit, brush: snowpack.brush, end: snowpack.end,
    preview: snowpack.preview, clearPreview: snowpack.clearPreview};
}
