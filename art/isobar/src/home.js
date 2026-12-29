import * as THREE from '../vendor/three.module.min.js';

// Local coordinates of both projected surfaces match the director's print.
// Only their shared, untransformed groups are used for mobile framing.
const mountainVertex = `
  varying vec2 at;
  uniform vec2 eye;
  void main() {
    at = uv;
    float ridge = 1. - smoothstep(.25, .95, abs(uv.y - .38) * 2.);
    float relief = 1. - smoothstep(.15,.65,uv.y);
    float taper = smoothstep(0., .07, min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)));
    vec3 p = position;
    p.z += 10. * relief;
    p.xy += eye * (.46 + ridge - 1.7 * relief) * taper;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }
`;

const mountainFragment = `
  uniform sampler2D plate;
  uniform sampler2D ice;
  uniform sampler2D vapor;
  uniform float seconds;
  uniform float exposure;
  varying vec2 at;
  void main() {
    vec3 mountain = texture2D(plate, at).rgb;
    vec2 local = (at * vec2(1672.,941.) - vec2(596.,137.)) / vec2(96.,64.);
    vec2 edge = min(local, 1. - local) * vec2(96.,64.);
    mountain = mix(mountain, texture2D(ice, local).rgb, smoothstep(1.,11.,min(edge.x,edge.y)));
    // Broad low cloud crosses the valley. A faster, thinner plume spills
    // over the two summits in the direction of the prevailing wind.
    vec2 flow = vec2(at.x, at.y + .43 * at.x);
    vec2 valley = (at - vec2(.20, .404)) * vec2(2.7, 6.3);
    vec2 crest = vec2(at.x - .32, flow.y - .666) * vec2(5., 24.);
    float haze = exp(-dot(valley, valley));
    float jet = exp(-dot(crest, crest));
    float vaporA = texture2D(vapor, at * vec2(2.1, 2.6) - vec2(seconds * .014, 0.)).r;
    float vaporB = texture2D(vapor, flow * vec2(3.1, 7.) - vec2(seconds * .085, .004 * seconds)).r;
    float mist = (.109 + .116 * exposure) * haze * smoothstep(.22,.87,vaporA)
               + (.168 + .233 * exposure) * jet * smoothstep(.1,.9,vaporB * .66 + vaporA * .34);
    gl_FragColor = vec4(mix(mountain, vec3(.926, .868, .821), mist), 1.);
    #include <colorspace_fragment>
  }
`;

const hoodVertex = `
  varying vec2 at;
  varying vec3 surface;
  varying float tension;
  uniform vec2 eye;
  uniform float inhale;
  uniform float gust;
  void main() {
    at = uv;
    vec2 print = vec2(624. + 1048. * at.x, 941. - 1361. * at.y);
    float x = print.x;
    float y = print.y;
    float arm = smoothstep(441., 650., y + .43 * (x - 1050.));
    float cuff = smoothstep(660., 812., y + .22 * (x - 1085.));
    float brim = (1. - smoothstep(150., 211., y)) * (1. - smoothstep(1040., 1190., x));
    float seal = smoothstep(430., 557., y) * (1. - smoothstep(552., 630., y));
    float seam = y - 697. - .00084 * (x - 990.) * (x - 990.);
    float rope = exp(-pow(abs((x - 1618.) * .008), 2.) - pow(abs((y - 295.) * .014), 2.));
    float right = 1. - smoothstep(1632., 1672., x);
    float bottom = 1. - smoothstep(864., 941., y);
    float ab = y - 524. + .296 * (x - 1210.);
    float roundness = 1. - smoothstep(0., 505., abs(x - 1090.));
    vec3 p = position;
    float height = 10. + 9. * roundness + 3. * seal + 11. * arm + 22. * cuff;
    float crease = 3.2 * sin(x * .033 + y * .016) + 1.4 * sin(x * .083 - y * .011);
    height += 5.7 * exp(-.0011 * ab * ab) - 3.2 * exp(-.0037 * seam * seam);
    float loft = (.22 + arm * 3.14 + seal * .34 + cuff * .41) * inhale;
    height += 1.42 * loft + crease;
    p.z += height;
    vec2 lean = eye * (.58 + .11 * height);
    lean.x -= (.53 + arm * 1.61 + cuff * .67) * inhale;
    lean.y += loft;
    lean += gust * vec2(brim * 1.12 - rope * 2.2, rope * 1.4 - brim * .5);
    p.xy += lean * vec2(right, bottom);
    tension = arm * inhale + .5 * brim * gust;
    surface = p;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }
`;

const hoodFragment = `
  varying vec2 at;
  varying vec3 surface;
  varying float tension;
  uniform vec2 eye;
  uniform sampler2D shell;
  void main() {
    vec4 fabric = texture2D(shell, at);
    vec3 n = normalize(cross(dFdx(surface), dFdy(surface)));
    vec3 light = normalize(vec3(-.45 + .055 * eye.x, .66, 1.));
    float glint = pow(max(0., dot(n, light)), 8.);
    // White thread and snow crystals catch a glancing sidelight. Their UVs
    // are part of the shoulder itself and stay registered in a deep breath.
    float stitch = smoothstep(.26, .7, fabric.g);
    float scatter = .033 * (.41 + glint + .43 * stitch);
    fabric.rgb *= 1. + scatter * (tension + .22 * eye.y);
    fabric.rgb += glint * (.003 + .002 * tension) * vec3(1., .75, .61);
    gl_FragColor = fabric;
    #include <colorspace_fragment>
  }
`;

function projection(geometry, uniforms, vertexShader, fragmentShader, transparent) {
  const surface = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    vertexShader, fragmentShader, uniforms, transparent, depthWrite: !transparent
  }));
  surface.frustumCulled = false;
  return surface;
}

// One instanced draw for the three figures. The tapered limb ends have
// analytic coverage, so the pole shafts survive at subpixel widths.
function glacierTeam(bg, eye) {
  const geometry = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry());
  const segments = new THREE.InstancedBufferAttribute(new Float32Array(96 * 4), 4);
  const section = new THREE.InstancedBufferAttribute(new Float32Array(96 * 4), 4);
  geometry.setAttribute('segment', segments);
  geometry.setAttribute('section', section);
  const vertex = `
    attribute vec4 segment;
    attribute vec4 section;
    varying vec2 point;
    varying vec4 shape;
    varying float span;
    uniform vec2 eye;
    void main() {
      shape = section;
      vec2 axis = segment.zw - segment.xy;
      span = max(.001, length(axis));
      axis /= span;
      float pad = max(shape.x, shape.y) + 2.;
      point = position.xy * vec2(span + 2. * pad, 2. * pad);
      point.x += .5 * span;
      vec2 p = segment.xy + mat2(axis, vec2(axis.y,-axis.x)) * point;
      vec2 pos = vec2(p.x - 836., 470.5 - p.y);
      float v = 1. - p.y / 941.;
      float ridge = 1. - smoothstep(.25, .95, abs(v - .38) * 2.);
      pos += eye * (.46 + ridge - 1.7 * (1. - smoothstep(.15,.65,v)));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 12., 1.);
    }
  `;
  const fragment = `
    varying vec2 point;
    varying vec4 shape;
    varying float span;
    void main() {
      float along = clamp(point.x, 0., span);
      float radius = mix(shape.x, shape.y, along / span);
      float dist = length(point - vec2(along,0.));
      float pixel = max(.54, .65 * length(fwidth(point)));
      float aa = max(pixel, radius);
      float opacity = (1. - smoothstep(aa - pixel, aa + pixel, dist)) * radius / aa;
      gl_FragColor = vec4(vec3(.97,1.,1.024) * shape.z, opacity * shape.w);
      #include <colorspace_fragment>
    }
  `;
  const mesh = projection(geometry, {eye}, vertex, fragment, true);
  mesh.renderOrder = 1;
  bg.add(mesh);

  let count = 0;
  function limb(x, y, tx, ty, width, tip, tone, alpha = 1) {
    segments.setXYZW(count, x, y, tx, ty);
    section.setXYZW(count++, width, tip, tone, alpha);
  }
  const ground = (x, portrait) => {
    const d = x - (portrait ? 432 : 622);
    return portrait ? 687 + .49 * d : 771 + .211 * d - .0008 * Math.min(0, d) ** 2;
  };

  // Stride is parameterized by distance, not a timer. During stance the
  // phase term cancels the hip's travel, fixing each boot and pole in world
  // space even when the visitor pauses or reverses the drag.
  function walker(id, ascent, portrait, activity) {
    const stride = (portrait ? 3.12 : 4.81) * (1 - id * .023);
    const distance = ascent * (portrait ? 25 : 38.48);
    const phase = distance / stride + [0, 1.095, .173][id];
    const x = (portrait ? [434,450,466] : [622,640,659])[id] - distance;
    const y = ground(x, portrait);
    const scale = (portrait ? .82 : 1) * (1 + .027 * (id === 1 ? 1 : -id));
    const w = scale * (portrait ? Math.min(1.5, bg.scale.y / bg.scale.x) : 1);
    const hip = y - scale * (6.25 + .34 * activity * Math.sin(Math.PI * phase) ** 2);
    const neckX = x - w * (1.08 + .1 * id + .18 * Math.cos(phase * Math.PI * 2));
    const neck = hip - 4.43 * scale;
    const coat = [.024,.011,.019][id];
    limb(x, y + .2, x + w * 10.7, y + scale * 3.3, 1.07, .46, .028, .19);
    for (let side = 0; side < 2; side++) {
      const u = (phase + side) % 2;
      const swing = THREE.MathUtils.smoothstep(u, 1.04, 1.96);
      // If a drag stops mid-stride, lower the free boot and pole vertically.
      const lift = 1.55 * Math.sin(swing * Math.PI) * scale * activity;
      const footX = x + stride * (u - .5 - 2 * swing);
      const floor = ground(footX, portrait);
      const toe = floor - lift - .42;
      const kneeX = (x + footX) * .5 - (.64 * w + .59 * lift);
      const kneeY = (hip + toe) * .5;
      limb(footX - w, floor, footX + 2 * w, floor + .41, .54, .41, .04, .34 - lift * .14);
      limb(x, hip, kneeX, kneeY, .91 * w, .74 * w, side ? .012 : .032);
      limb(kneeX, kneeY, footX, toe, .75 * w, .54 * w, .018);
      limb(footX + .2, toe, footX - w * 1.02, toe, .59, .45, .01);
      const tipX = footX + w * (side ? -3.73 : 2.3);
      const handX = neckX + w * (side ? -2.39 : 1.64) + .24 * (footX - x);
      const handY = hip - 1.57 * scale - lift * .46;
      const elbowX = neckX + w * (side ? -.8 : 1.59);
      limb(tipX, ground(tipX, portrait) - lift, handX, handY, .16, .26, .015, .81);
      limb(neckX, neck, elbowX, handY - .17, .88 * w, .71 * w, coat);
      limb(elbowX, handY - .17, handX, handY, .7 * w, .56 * w, coat);
    }
    limb(neckX, neck, x, hip, 1.63 * w, 1.34 * w, coat);
    limb(neckX + 2 * w, neck - .36 + .29 * id, x + 1.77 * w, hip - 1.35, 1.16 * w, 1.04 * w, .009);
    limb(neckX - .18, neck - 1.93 * scale, neckX, neck - .84, 1.1 * w, 1.04 * w, .013);
  }

  return (ascent, portrait, pace) => {
    count = 0;
    const activity = THREE.MathUtils.smoothstep(pace, .02, .29);
    for (let i = 0; i < 3; i++) walker(i, ascent, portrait, activity);
    geometry.instanceCount = count;
    section.needsUpdate = segments.needsUpdate = true;
  };
}

export async function createHome({scene, load, mobile}) {
  const [plate, shell, cord, vapor, ice] = await Promise.all(
    ['bg', 'shell', 'cord', 'mist', 'ice'].map(key => load(`home-${key}.webp`))
  );
  vapor.colorSpace = THREE.NoColorSpace;
  vapor.wrapS = vapor.wrapT = THREE.RepeatWrapping;
  vapor.needsUpdate = true;

  const bg = new THREE.Group();
  const fg = new THREE.Group();
  bg.position.set(836, 470.5, 0);
  scene.add(bg, fg);
  const eye = {value: new THREE.Vector2()};
  const seconds = {value: 0};
  const exposure = {value: 0};
  const inhale = {value: 0};
  const gust = {value: 0};
  bg.add(projection(new THREE.PlaneGeometry(1672, 941, 40, 32),
    {eye, seconds, exposure, plate: {value: plate}, ice: {value: ice}, vapor: {value: vapor}},
    mountainVertex, mountainFragment, false));
  const walk = glacierTeam(bg, eye);

  const cloth = projection(new THREE.PlaneGeometry(1048, 1361, mobile ? 75 : 136, mobile ? 92 : 170),
    {eye, inhale, gust, shell: {value: shell}}, hoodVertex, hoodFragment, true);
  cloth.position.set(1148, 680.5, 9);
  cloth.renderOrder = 3;
  fg.add(cloth);

  // Pivot both strands around the same eyelet. A damped pendulum preserves
  // loop length while lagging the more tightly constrained hood and collar.
  const pivot = new THREE.Group();
  const loop = new THREE.Mesh(new THREE.PlaneGeometry(112, 128),
    new THREE.MeshBasicMaterial({map: cord, transparent: true, depthWrite: false}));
  loop.position.set(-44, -46, 0);
  loop.renderOrder = 4;
  pivot.add(loop);
  fg.add(pivot);
  let angle = 0;
  let velocity = 0;
  let drift = 0;
  function update({dt, time, px, py, reduced, ascent = 0, pace = 0, mobile: portrait = mobile}) {
    const speed = reduced ? 0 : 1;
    walk(ascent, portrait, pace);
    exposure.value += (speed * (.44 * ascent + .56 * pace) - exposure.value) * (1 - Math.exp(-dt * 4));
    drift += dt * exposure.value * 2.1;
    const breath = time * 1.49;
    eye.value.set(-px * speed, py * speed);
    seconds.value = reduced ? 0 : time + drift;
    const stride = Math.sin(ascent * 16 * Math.PI) * pace;
    inhale.value = speed * (.86 * Math.sin(breath) + .14 * Math.sin(2 * breath - .88) + .33 * stride);
    gust.value = speed * ((.68 * Math.sin(2.8 * time) + .32 * Math.sin(4.23 * time + .39)) *
        (1 + .68 * exposure.value) - .86 * exposure.value + .19 * stride);
    const target = .036 * gust.value + .011 * inhale.value + .016 * eye.value.x;
    const step = Math.min(dt, .05);
    velocity += (target - angle) * 36 * step;
    velocity *= Math.exp(-3.2 * step);
    angle += step * velocity;
    pivot.rotation.z = speed * angle;
    pivot.position.set(1056 + eye.value.x * 3.17 - .75 * inhale.value,
      449 + eye.value.y * 3.17 + .92 * inhale.value, 53);
  }
  update({dt: 0, time: 0, px: 0, py: 0, reduced: false});
  return {bg, fg, update};
}
