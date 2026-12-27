import { mixes, type Note, type Setting, type Voice } from './score.ts';

const tau = 2 * Math.PI;
function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
}

// A short bank of local, reusable samples. Bright strings lose their high modes first.
function instrument(ctx: BaseAudioContext, voice: Voice, key: number) {
  const rate = 24000;
  const seconds = {
    bass: 2.3,
    lute: 1.55,
    lyre: 1.95,
    pipe: 1.7,
    drum: 0.52,
    rim: 0.24,
    brush: 0.14,
    horn: 1.8,
    tabor: 0.72,
  }[voice];
  const b = ctx.createBuffer(1, Math.ceil(rate * seconds), rate),
    data = b.getChannelData(0);
  const hz = 440 * 2 ** ((key - 69) / 12),
    noise = random(913 + key);
  function mode(freq: number, decay: number, amp: number, delay = 0) {
    const angle = (tau * freq) / rate,
      r = Math.exp(-1 / (rate * decay));
    const a = 2 * r * Math.cos(angle),
      c = r * r;
    let x = 0,
      y = (-Math.sin(angle) * amp) / r;
    for (let i = delay; i < data.length; i++) {
      const z = a * x - c * y;
      data[i] += z;
      y = x;
      x = z;
    }
  }
  if (voice === 'horn') {
    // Rounded brass attack. Upper partials bloom after the lip finds the pitch.
    let phase = 0,
      air = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      phase +=
        ((hz * tau) / rate) *
        (1 - 0.047 * Math.exp(-33 * t) + 0.0036 * Math.sin(t * 28 + key) * Math.min(1, t * 2));
      air = 0.91 * air + 0.09 * noise();
      // Breath swells behind the attack, then the bell darkens as pressure falls.
      const breath = 0.91 + 0.12 * Math.sin(5 * t) + 0.024 * Math.sin(27 * t + key);
      const sheen = (1 - Math.exp(-t * 27)) * (0.38 + 0.92 * Math.exp(-t * 3));
      const edge =
        0.35 * Math.sin(phase * 3 + 0.4) +
        0.19 * Math.sin(phase * 4) +
        0.146 * Math.sin(phase * 5 - 0.3) +
        0.07 * Math.sin(phase * 7);
      data[i] =
        0.43 * breath * (Math.sin(phase) + (0.32 + 0.34 * sheen) * Math.sin(phase * 2 + 0.17) +
          sheen * edge + (0.12 + 0.34 * Math.exp(-22 * t)) * air);
    }
  } else if (voice === 'tabor') {
    mode(72, 0.171, 0.68);
    mode(116, 0.122, 0.37);
    mode(157, 0.085, 0.23);
    mode(251, 0.054, 0.152);
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      data[i] +=
        0.28 * Math.sin(tau * (89 * t + 1.7 * (1 - Math.exp(-t * 51)))) * Math.exp(-t * 27) +
        0.11 * noise() * Math.exp(-t * 98);
    }
  } else if (voice === 'pipe') {
    let phase = 0,
      air = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const bend = 1 - 0.016 * Math.exp(-t * 37) + 0.0035 * Math.sin(tau * 4.83 * t) * Math.min(1, t * 3);
      phase += ((hz * tau) / rate) * bend;
      air = 0.77 * air + 0.23 * noise();
      const body = Math.sin(phase) + 0.19 * Math.sin(phase * 2) + 0.075 * Math.sin(phase * 3 + 0.7);
      data[i] = 0.52 * (body + 0.11 * air) * (1 + 0.035 * Math.sin(31 * t));
    }
  } else if (voice === 'drum' || voice === 'rim' || voice === 'brush') {
    if (voice === 'drum') {
      mode(84, 0.113, 0.78);
      mode(137, 0.062, 0.38);
      mode(204, 0.04, 0.2);
    }
    if (voice === 'rim') {
      mode(319, 0.049, 0.58);
      mode(512, 0.03, 0.29);
      mode(873, 0.022, 0.16);
    }
    let prev = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate,
        n = noise();
      data[i] +=
        (n - prev) *
        (voice === 'brush' ? 0.41 * Math.sin((Math.PI * t) / seconds) ** 2 : voice === 'rim' ? 0.58 : 0.24) *
        Math.exp(-t * (voice === 'brush' ? 12 : 143));
      prev = n;
    }
  } else {
    const bass = voice === 'bass',
      bright = voice === 'lyre';
    const pick = (bright ? 0.126 : bass ? 0.27 : 0.208) + 0.009 * noise();
    for (let h = 1; h <= 17; h++) {
      const f = hz * h * (1 + 0.000048 * h * h);
      const decay = (bass ? 0.635 : bright ? 0.51 : 0.36) / (1 + 0.14 * (h - 1) ** 1.4);
      const body =
        1 + 0.36 * Math.exp(-(((f - 865) / 135) ** 2)) + 0.18 * Math.exp(-(((f - 1920) / 217) ** 2));
      const strength = (0.56 * body * Math.sin(Math.PI * h * pick)) / (Math.sin(Math.PI * pick) * h ** 1.73);
      mode(f, decay, strength);
      if (!bass) mode(f * 1.0042, decay * 0.88, strength * 0.42, 201);
    }
    mode(192, 0.041, 0.065);
    mode(373, 0.024, 0.047);
    if (!bass) {
      mode(hz * 2.001, 0.65, 0.055, 369);
      mode(hz * 0.998, 0.78, 0.079, 313);
    }
    for (let i = 0; i < 1200; i++) data[i] += 0.077 * noise() * Math.exp(-i / 210);
  }
  return b;
}

const pan = {
  lute: -0.28,
  lyre: 0.15,
  bass: 0,
  pipe: 0.25,
  drum: -0.08,
  rim: 0.24,
  brush: -0.35,
  horn: 0.135,
  tabor: 0,
};
export function ensemble(ctx: BaseAudioContext) {
  const master = ctx.createGain(),
    room = ctx.createConvolver(),
    send = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  const ir = ctx.createBuffer(2, Math.round(ctx.sampleRate * 1.65), ctx.sampleRate);
  const noise = random(831);
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    let prev = 0;
    for (let i = Math.floor(0.019 * ctx.sampleRate); i < data.length; i++) {
      prev = 0.78 * prev + 0.22 * noise();
      data[i] = prev * Math.exp((-5 * i) / ctx.sampleRate);
    }
  }
  room.buffer = ir;
  send.gain.value = 0.55;
  send.connect(room).connect(master);
  function bus() {
    const node = ctx.createGain();
    node.connect(master);
    node.connect(send);
    return node;
  }
  const section = () => ({ strings: bus(), lead: bus(), rhythm: bus() });
  let groups = section();
  let arena = false;
  const cache = new Map<string, AudioBuffer>();
  function note(n: Note, time: number) {
    const id = n.voice + n.key;
    let sample = cache.get(id);
    if (!sample) {
      sample = instrument(ctx, n.voice, n.key);
      cache.set(id, sample);
    }
    const source = ctx.createBufferSource(),
      env = ctx.createGain(),
      spatial = ctx.createStereoPanner();
    source.buffer = sample;
    const wind = n.voice === 'pipe' || n.voice === 'horn';
    const group = wind || n.voice === 'lyre' ? groups.lead : n.key ? groups.strings : groups.rhythm;
    spatial.pan.value = pan[n.voice];
    const end = time + Math.min(n.length, sample.duration);
    const level = n.level * (1 + 0.052 * Math.cos(n.at * 61));
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(level, time + (wind ? 0.053 : 0.0038));
    env.gain.linearRampToValueAtTime(level * 0.86, end - Math.min(0.117, (end - time) * 0.32));
    env.gain.linearRampToValueAtTime(0, end);
    source.connect(env).connect(spatial).connect(group);
    source.start(time);
    source.stop(end);
  }
  function mix(setting: Setting, time = ctx.currentTime) {
    const scene = mixes[setting];
    const switchScore = (setting === 'arena') !== arena;
    if (switchScore) {
      // Already scheduled notes finish on their own buses, even on a rapid return.
      for (const node of Object.values(groups)) node.gain.setTargetAtTime(0, time, 0.091);
      groups = section();
      for (const node of Object.values(groups)) node.gain.value = 0;
      arena = setting === 'arena';
    }
    for (const k of Object.keys(groups) as (keyof typeof groups)[]) {
      groups[k].gain.setTargetAtTime(scene[k], time, switchScore ? 0.104 : 0.36);
    }
  }
  return { note, mix, volume: master.gain };
}
