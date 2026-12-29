import * as THREE from '../vendor/three.module.min.js';

// The last rock is the outcrop under the ring in Snow, now seen from the
// other side of the pass. All terrain coordinates use the 1672 × 941 print.
const fragmentShader = `
  uniform sampler2D glacier, pass, summit, scree, mist;
  uniform vec2 eye;
  uniform float seconds, clearing;
  varying vec2 pixel;

  vec3 terrain(sampler2D plate, vec2 p) {
    return texture2D(plate, vec2(p.x / 1672., 1. - p.y / 941.)).rgb;
  }
  float density(vec2 uv) {
    vec2 flow = vec2(seconds * .014, seconds * .001);
    float broad = texture2D(mist, uv - flow).r;
    float whorl = texture2D(mist, uv * 2.16 - flow * 3.12 + .065 * broad).r;
    return broad * .68 + whorl * .32;
  }
  float halo(vec2 d) {
    return exp(-dot(d, d));
  }

  void main() {
    vec2 p = pixel;
    float veil = 1. - clearing;
    vec2 offset = (p - vec2(836.,442.)) / vec2(1672.,941.);
    // Distant saddles separate as we gain the crest. Only sample the
    // original, unoccluded halves of the Wind and Home photographs.
    float border = smoothstep(0.,150.,min(p.x,1672.-p.x));
    vec2 distant = p + (offset * 205. * veil + eye * 1.5) * border;
    vec2 windUv = vec2(distant.x * .91 + 22., (distant.y - 545.) * 1.04 + 406.);
    vec2 iceUv = vec2((1672. - distant.x) * .93 + 15., (distant.y - 525.) * 1.13 + 399.);
    windUv.y = 410. + (windUv.y-410.)*mix(.58,1.,smoothstep(0.,310.,p.y));
    iceUv.y = 410. + (iceUv.y-410.)*mix(.49,1.,smoothstep(0.,344.,p.y));
    vec3 left = terrain(pass,windUv);
    vec3 right = terrain(glacier,min(iceUv,vec2(971.,736.)));
    vec3 land = mix(left, right, smoothstep(735.,962.,distant.x));
    vec3 cloudLight = vec3(.928,.831,.733);
    land = mix(land, cloudLight, .18);

    // Warm light grazing the upper cloud deck. The thin high cloud stays
    // behind the type, while a faster layer crosses the lower saddle.
    float sky = 1. - smoothstep(290.,505.,p.y);
    float light = halo((p - vec2(1240.,407.)) / vec2(468.,250.));
    float cirrus = density(p / vec2(1310.,730.));
    vec3 daylight = vec3(.766,.668,.58) + .135 * cirrus;
    daylight -= vec3(.118,.096,.05) * sky;
    land = mix(land, daylight, .67 * sky);
    land += vec3(.147,.094,.027) * light * (.5 + .5 * clearing);
    float bank = density(p / vec2(810.,327.) + offset * veil);
    float horizon = smoothstep(480.,720.,p.y + bank * 101.);
    float cloud = horizon * smoothstep(.17,.70,bank);
    land = mix(land, cloudLight, .84 * cloud);

    // A bank of intervening rock slopes away on the right. Its crest is
    // behind the near outcrop and its foot disappears into the valley fog.
    vec2 ledge = vec2(615.,26.) + (p - vec2(835.,524.)) / vec2(1.12,1.65);
    ledge += offset * 50. * veil + eye;
    vec2 rockUv = vec2(ledge.x/1450., 1.-ledge.y/711.);
    vec4 rock = texture2D(scree, rockUv);
    float rough = texture2D(mist, p/vec2(167.,104.)).r;
    float coverage = texture2D(scree, rockUv + vec2(0.,.004 + .027*rough)).a;
    coverage *= smoothstep(814.,940.,p.x);
    float falloff = smoothstep(904.,1331.,p.x);
    vec3 face = mix(rock.rgb * vec3(.91,.98,1.), cloudLight, (.09 + .23 * bank + .27*falloff));
    land = mix(land, face, coverage);

    // The same crest used in Snow. Sample a feathered contour along its
    // snow line, preserving small islands of windblown ice at the edge.
    vec2 peak = vec2(379.,642.) + (p - vec2(836.,442.)) / vec2(2.21,1.73);
    peak += offset * eye * 4.;
    vec3 ridge = terrain(summit, peak);
    float line = 642. + .45 * abs(peak.x - 379.);
    float fold = peak.x + 43. * smoothstep(680.,881.,peak.y) + rough*9.;
    float edge = smoothstep(-43.,-3.,peak.y-line) * (1.-smoothstep(421.,476.,fold));
    float snow = 1. - smoothstep(.21,.72,ridge.g);
    float fringe = smoothstep(0.,46.,peak.y-line);
    float matte = edge * mix(snow,1.,fringe);
    vec2 mountainUv = vec2(peak.x/1672.,1.-peak.y/941.);
    vec3 base = textureLod(summit,mountainUv,1.47).rgb;
    vec3 granite = max(vec3(.003),ridge*1.045 + (ridge-base)*.57);
    granite *= 1. + .14 * vec3(1.,.61,.29)*exp(-.024*abs(peak.y-line))*clearing;
    land = mix(land, granite, matte);

    // Loose powder travelling across the summit slows as the wind dies.
    vec2 stream = vec2(p.x, p.y + .22 * (p.x-836.));
    float plume = density(stream / vec2(1060.,177.) + vec2(-.024 * seconds,0.));
    float spindrift = halo((stream - vec2(878.,467.)) / vec2(431.,61.));
    float drift = spindrift * (.14 + .43 * veil) * smoothstep(.21,.91,plume);
    float funnel = halo((p-vec2(1121.,681.))/vec2(343.,90.));
    drift += funnel * smoothstep(.21,.84,plume) * .46;
    land = mix(land, cloudLight, drift);

    // Shadowed moraine across the valley. The original climbers sit beyond
    // the right edge of this sample, so no silhouettes appear on the pass.
    vec2 moraine = vec2(0.,658.) + (p-vec2(693.,717.))/vec2(1.68,.9);
    vec3 gully = terrain(glacier,min(moraine,vec2(589.,939.)));
    float depth = smoothstep(0.,202.,moraine.x);
    float edgeMask = smoothstep(702.,779.,p.y) * (1.-smoothstep(.19,.53,gully.g));
    float toe = smoothstep(791.,848.,p.y + rough * 27.) * smoothstep(705.,861.,p.x);
    land = mix(land,gully,max(toe,depth*edgeMask));
    land *= 1. - .62 * smoothstep(713.,941.,p.y) * smoothstep(1100.,1540.,p.x);
    float mistCover = veil * (.32 + .53 * bank);
    land = mix(land, cloudLight, mistCover);
    // A fixed grain avoids temporal flicker when the user pauses mid-pull.
    float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.00584))));
    land += .018 * (grain - .5) * sqrt(max(land, vec3(.014)));
    gl_FragColor = vec4(land, 1.);
    #include <colorspace_fragment>
  }
`;

export async function createSummit({scene,load}) {
  const [glacier, pass, summit, scree, mist] = await Promise.all([
    'home-bg.webp', 'wind-bg.webp', 'snow-bg.webp', 'wind-ledge.webp', 'home-mist.webp'
  ].map(load));
  if (mist.colorSpace !== THREE.NoColorSpace || mist.wrapS !== THREE.RepeatWrapping) {
    mist.colorSpace = THREE.NoColorSpace;
    mist.wrapS = mist.wrapT = THREE.RepeatWrapping;
    mist.needsUpdate = true;
  }
  const uniforms = {
    glacier: {value: glacier}, pass: {value: pass}, summit: {value: summit},
    scree: {value: scree}, mist: {value: mist}, eye: {value: new THREE.Vector2()},
    seconds: {value: 0}, clearing: {value: 0}
  };
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(1672,941), new THREE.ShaderMaterial({
    uniforms, fragmentShader,
    vertexShader: `
      varying vec2 pixel;
      void main() {
        pixel = vec2(uv.x,1.-uv.y)*vec2(1672.,941.);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`
  }));
  scene.add(bg);
  function update({dt,progress,px,py,reduced}) {
    const clear = THREE.MathUtils.smoothstep(progress,3.31,3.98);
    uniforms.clearing.value = clear;
    uniforms.eye.value.set(reduced ? 0 : px,reduced ? 0 : py);
    uniforms.seconds.value += dt * (reduced ? .12 : 1.64 - .96 * clear);
  }
  return {bg,update};
}
