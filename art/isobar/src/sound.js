// All sources are generated locally. The graph uses the caller's clock so the
// interactive site and a frame-scheduled OfflineAudioContext share one score.
const TAU = Math.PI * 2;
const clamp = value => Math.min(1, Math.max(0, value));

function generator(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function sources(context) {
  const random = generator(2840);
  // The highest contact resonance is around 7 kHz. Use a 32 kHz native
  // sample rate for the source bank and let Web Audio resample at playback.
  const rate = 32000;
  function buffer(duration, channels, fill) {
    const result = context.createBuffer(channels, Math.ceil(rate * duration), rate);
    for (let i = 0; i < channels; i++) fill(result.getChannelData(i));
    return result;
  }

  const air = buffer(5.37, 2, samples => {
    for (let i = 0; i < samples.length; i++) samples[i] = random() * 2 - 1;
  });

  // Impulsive grains excite a pair of damped modes. Short grains form the
  // fine drizzle, long ones the lower sound of a shell draped over a body.
  function scatter(samples, density, frequency, duration) {
    const count = Math.floor(samples.length * density / rate);
    for (let grain = 0; grain < count; grain++) {
      const start = Math.floor(random() * samples.length);
      const pitch = frequency * (.47 + random());
      const amp = .2 + random() ** 3;
      const decay = Math.exp(-1 / (duration * rate * (.45 + random())));
      const coeff = 2 * Math.cos(TAU * pitch / rate);
      let a = Math.sin(TAU * pitch / rate), b = 0, env = amp;
      for (let i = 0; env > .003; i++) {
        samples[(start + i) % samples.length] += env * (.55 * a + random() - .5);
        const next = coeff * a - b;
        b = a;
        a = next;
        env *= decay;
      }
    }
  }

  function normalizeRms(samples) {
    let sum = 0;
    for (const s of samples) sum += s * s;
    const gain = .1 * Math.sqrt(samples.length / sum);
    for (let i = 0; i < samples.length; i++) samples[i] *= gain;
  }

  const drizzle = buffer(4.17, 2, samples => {
    scatter(samples, 433, 3710, .0013);
    scatter(samples, 76, 1070, .0043);
    normalizeRms(samples);
  });
  const crust = buffer(2.43, 2, samples => {
    scatter(samples, 788, 5400, .0022);
    scatter(samples, 174, 1830, .0032);
    scatter(samples, 80, 460, .009);
    normalizeRms(samples);
  });

  function impact(buckle) {
    return buffer(.19, 1, samples => {
      const pitch = .80 + random() * .4;
      const modes = buckle
        ? [[1510, .017, .34], [2390, .009, .23], [4413, .025, .12]]
        : [[320, .019, .36], [818, .007, .34], [1835, .004, .16]];
      for (let i = 0; i < samples.length; i++) {
        const t = i / rate;
        const bend = buckle ? 1 : 1 + t * 1.44;
        let s = (random() - .5) * Math.exp(-t / (buckle ? .004 : .0085));
        for (const [hz, decay, strength] of modes) {
          s += strength * Math.sin(TAU * pitch * bend * hz * t) * Math.exp(-t / decay);
        }
        samples[i] = s * Math.min(1, i * .2);
      }
      // Splintering on the taped seam or a second, much quieter cord stop.
      const gap = Math.round((buckle ? .052 : .014 + random() * .012) * rate);
      for (let i = gap; i < samples.length; i++) {
        samples[i] += (buckle ? .34 : .19) * samples[i-gap];
      }
    });
  }
  const hits = Array.from({length: 5}, () => impact(false));
  const clasp = impact(true);
  // Heel compression followed by a quieter roll through loose crystals.
  const boots = Array.from({length: 3}, () => buffer(.29, 1, samples => {
    scatter(samples, 700, 3110, .0019);
    scatter(samples, 540, 720, .0046);
    scatter(samples, 395, 194, .0062);
    normalizeRms(samples);
    let pressure = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = i / rate;
      const heel = Math.exp(-t / .061) * Math.min(1, i / 410);
      const toe = Math.exp(-((t - .106) ** 2) / .0011);
      pressure += .039 * (random() - .5 - pressure);
      samples[i] = (samples[i] + 1.94 * pressure) * (heel + .36 * toe) * Math.min(1, (.29 - t) * 38);
    }
  }));
  return {air, drizzle, crust, hits, buckle: clasp, boots};
}

export function createSound(context) {
  const bank = sources(context);
  const random = generator(5600);
  const active = new Set();
  const output = context.createGain();
  output.gain.value = 0;
  const rumbleCut = context.createBiquadFilter();
  rumbleCut.type = 'highpass';
  rumbleCut.frequency.value = 48;
  rumbleCut.Q.value = -.8;
  const softClip = context.createWaveShaper();
  softClip.curve = Float32Array.from({length: 2049}, (_, i) => Math.tanh(i / 1024 - 1));
  output.connect(rumbleCut).connect(softClip).connect(context.destination);

  function source(buffer, rate, loop) {
    const node = context.createBufferSource();
    node.buffer = buffer;
    node.loop = loop;
    node.playbackRate.value = rate;
    active.add(node);
    node.onended = () => active.delete(node);
    return node;
  }

  // Each bus has a distinct speed and offset. Related layers can therefore
  // use the same noise buffer without a stationary comb filter.
  function bed(buffer, type, hz, q, rate) {
    const track = source(buffer, rate, true);
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    filter.Q.value = q;
    const gain = context.createGain();
    gain.gain.value = 0;
    const pan = context.createStereoPanner();
    track.connect(filter).connect(gain).connect(pan).connect(output);
    track.start(context.currentTime, random() * buffer.duration);
    return {volume: gain.gain, pan: pan.pan, hz: filter.frequency};
  }
  const valley = bed(bank.air, 'lowpass', 240, -.8, .76);
  const ridge = bed(bank.air, 'bandpass', 482, 2.1, .94);
  const gust = bed(bank.air, 'bandpass', 1190, .78, .83);
  const cloth = bed(bank.air, 'lowpass', 350, 1, .88);
  const water = bed(bank.air, 'lowpass', 4650, -.6, .97);
  const drops = bed(bank.drizzle, 'lowpass', 6300, .08, .98);
  const scatter = bed(bank.drizzle, 'highpass', 1840, .08, 1.13);
  const exhale = bed(bank.air, 'bandpass', 950, 1, 1.08);
  const grains = bed(bank.crust, 'lowpass', 3150, -.65, 1);
  const friction = bed(bank.air, 'bandpass', 1140, .7, .98);

  function strike(buffer, at, level, speed, side) {
    const transient = source(buffer, speed, false);
    const gain = context.createGain();
    const pan = context.createStereoPanner();
    gain.gain.value = level;
    pan.pan.value = side;
    transient.connect(gain).connect(pan).connect(output);
    transient.start(at);
  }

  let previousHits = 0;
  let previousPress = false;
  let lastDirection = 0;
  let lastBuckle = -1;
  let opened = false;
  let lastStep = -1;
  let planted = 0;
  let summitBreathOrigin = null;

  function update(values, at = context.currentTime) {
    const {time, progress, wind, press, intensity, scrub, hitCount, snowTime, enabled} = values;
    const {ascent = 0, pace = 0} = values;
    const step = Math.floor(progress * 8 + ascent * 4 + .04);
    const touchedDown = step !== planted;
    planted = step;
    // Continue the same breath after the Snow rig leaves the render list.
    if (progress <= 3 || summitBreathOrigin === null) summitBreathOrigin = time - snowTime;
    if (enabled !== opened) {
      opened = enabled;
      output.gain.setTargetAtTime(enabled ? 1 : 0, at, enabled ? .066 : .024);
    }
    if (!enabled) {
      previousHits = hitCount;
      previousPress = press;
      return;
    }
    const glide = (param, target, tau = .056) => param.setTargetAtTime(target, at, tau);
    // Cosine windows make the sum of adjacent scenes' squared gains unity.
    const weight = index => Math.cos(Math.PI / 2 * clamp(Math.abs(progress - index)));
    const rain = weight(1);
    const pass = weight(2);
    const snow = weight(3);
    const summit = weight(4);
    const force = Math.abs(wind);
    const climb = weight(0) * (.52 * ascent + .48 * pace);
    const swell = .8 + .15 * Math.sin(time * 1.04) + .102 * Math.sin(time * 2.37);
    const valleyGain = .51 - .21 * rain + .23 * pass - .19 * snow + .15 * climb;
    glide(valley.volume, swell * (valleyGain * (1 - summit) + .16 * summit));
    glide(valley.hz, 245 + 38 * Math.sin(.71 * time) + 195 * pass * force + 110 * climb - 53 * summit);
    const ridgeGain = .13 + .13 * pass - .09 * snow + .10 * climb;
    glide(ridge.volume, swell * (ridgeGain * (1 - summit) + .024 * summit));
    glide(ridge.hz, 370 + 104 * swell + 224 * force * pass + 124 * climb);
    glide(ridge.pan, .2 * Math.sin(.65 * time) + pass * wind * .39);
    if (touchedDown && pace > .02 && at - lastStep > .19) {
      const pressure = .20 + .34 * weight(0) + .14 * snow - .11 * summit;
      strike(bank.boots[step % 3], at, pressure * (.8 + .6 * pace),
        .89 + .11 * random(), step % 2 ? -.16 : .12);
      lastStep = at;
    }

    glide(water.volume, rain * (.106 + .085 * intensity), .042);
    glide(water.hz, 3580 + 1810 * intensity);
    glide(drops.volume, rain * (.226 + .145 * intensity), .027);
    glide(scatter.volume, rain * intensity * .279, .036);
    if (rain > .13 && (hitCount > previousHits || (press && !previousPress))) {
      const attack = press && !previousPress;
      const sample = bank.hits[Math.floor(random() * bank.hits.length)];
      strike(sample, at, rain * (attack ? .41 : .18 + .19 * random()),
        attack ? .76 : .84 + random() * .5, attack ? .17 : random() * .96 - .4);
    }
    previousHits = hitCount;
    previousPress = press;

    glide(gust.volume, pass * (.124 * swell + .234 * force) + .087 * climb, .068);
    glide(gust.hz, 794 + 839 * force + 153 * Math.sin(2.4 * time), .11);
    glide(gust.pan, .81 * pass * wind, .108);
    const flutter = .7 + .19 * Math.sin(time * 33) + .11 * Math.sin(time * 61);
    glide(cloth.volume, pass * force * flutter * .54, .022);
    glide(cloth.hz, 255 + 515 * flutter);
    glide(cloth.pan, wind * .48);
    const direction = pass > .52 && force > .43 ? Math.sign(wind) : 0;
    if (direction && lastDirection !== direction && at - lastBuckle > .29) {
      strike(bank.buckle, at + .087, pass * .22, .92 + .19 * random(), .36 + .32 * wind);
      lastBuckle = at;
    }
    lastDirection = direction;

    // The visible puffs keep their own clock when returning from a long
    // pause at the summit. Blend the breathing envelopes on the way back.
    const puff = phase => clamp((phase - .08) / .63) * clamp((2.11 - phase) / 1.4);
    const summitPhase = (time - summitBreathOrigin) % 4;
    const near = puff(snowTime % 4);
    const far = puff(summitPhase);
    const breath = near + (far - near) * summit;
    const inhale = clamp((summitPhase - 2.32) / .82) * clamp((3.87 - summitPhase) / .73);
    const closeBreath = snow * near * (.32 + .025 * Math.sin(17 * time));
    glide(exhale.volume, closeBreath + summit * (.13 * far + .046 * inhale), .069);
    glide(exhale.hz, 654 + 416 * breath + 47 * Math.sin(5.2 * time));
    glide(exhale.pan, .26 - .17 * breath);
    // A bare pass supplies just a quiet textile rasp. Fresh powder adds
    // the bright, irregular crunch in proportion to the displaced mass.
    const powder = clamp((scrub - .14) / .71);
    const rub = clamp(scrub / .14);
    glide(grains.volume, snow * .8 * powder, .016);
    glide(grains.hz, 2230 + 3810 * powder, .023);
    const rustle = summit * (.018 * inhale + .051 * pace) * flutter;
    glide(friction.volume, snow * rub * (.076 + .15 * powder) + rustle, .021);
    glide(friction.hz, 1050 + 1550 * powder - 415 * summit);
    glide(friction.pan, -.16 + .19 * Math.sin(4.9 * time));
  }

  function dispose() {
    const now = context.currentTime;
    output.gain.cancelScheduledValues(now);
    output.gain.setTargetAtTime(0, now, .008);
    for (const node of active) node.stop(now + .07);
    active.clear();
  }
  return {update, dispose};
}
