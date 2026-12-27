// Arena müziğini oyunun enstrümanlarıyla dosyaya çevirir: node tools/muzik/render.mjs <çıktı.mp4|.mp3|.wav> [--dovus] [--saniye N]
// --dovus üstüne oyundaki düzeylerle vuruş sesleri bindirir. Tarayıcı gerekmez, ffmpeg gerekir.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { ensemble } from '../../src/music/ensemble.ts';
import { arenaDuration, arenaScore } from '../../src/music/arena.ts';
import { cues } from '../../src/sound/blows.ts';

const rate = 48000;
const out = process.argv[2];
const option = (name) => process.argv.indexOf(name);
const fight = option('--dovus') > 0;
const seconds = option('--saniye') > 0 ? Number(process.argv[option('--saniye') + 1]) : arenaDuration + 2;
const size = Math.ceil(seconds * rate);
if (!out) throw Error('Çıktı dosyası gerekli');

// The small part of Web Audio that ensemble.ts uses. Sources are mixed straight into their group.
const sources = [];
class Param {
  constructor(value = 1) {
    this.value = value;
    this.points = [];
  }
  setValueAtTime(v, t) { this.points.push([t, v]); }
  linearRampToValueAtTime(v, t) { this.points.push([t, v]); }
  setTargetAtTime(v) { this.value = v; }
}
const node = (kind, extra) => ({ kind, to: [], connect(next) { this.to.push(next); return next; }, ...extra });
const ctx = {
  sampleRate: rate,
  currentTime: 0,
  destination: node('out'),
  createGain: () => node('gain', { gain: new Param() }),
  createConvolver: () => node('room'),
  createStereoPanner: () => node('pan', { pan: new Param(0) }),
  createBufferSource: () => node('source', { start(t) { sources.push([this, t]); }, stop() {} }),
  createBuffer(channels, length, sampleRate) {
    const data = Array.from({ length: channels }, () => new Float32Array(length));
    return { length, sampleRate, duration: length / sampleRate, getChannelData: (i) => data[i] };
  },
};
const band = ensemble(ctx);
band.mix('arena');
for (let loop = 0; loop < seconds; loop += arenaDuration)
  for (const n of arenaScore()) if (loop + n.at < seconds) band.note(n, loop + n.at);

const stereo = () => [new Float32Array(size), new Float32Array(size)];
const dry = stereo();
let impulse;
for (const [source, time] of sources) {
  const env = source.to[0], pan = env.to[0], group = pan.to[0];
  impulse ??= group.to[1].to[0].buffer;
  const data = source.buffer.getChannelData(0), ratio = source.buffer.sampleRate / rate;
  const angle = ((pan.pan.value + 1) * Math.PI) / 4, sides = [Math.cos(angle), Math.sin(angle)];
  const points = env.gain.points, first = Math.round(time * rate);
  let k = 0;
  for (let i = 0; first + i < size; i++) {
    const t = time + i / rate, p = i * ratio, j = Math.floor(p);
    if (t >= points.at(-1)[0] || j + 1 >= data.length) break;
    while (k + 2 < points.length && t >= points[k + 1][0]) k++;
    const [t0, v0] = points[k], [t1, v1] = points[k + 1];
    const level = (v0 + ((v1 - v0) * (t - t0)) / (t1 - t0)) * group.gain.value;
    const x = (data[j] + (data[j + 1] - data[j]) * (p - j)) * level;
    dry[0][first + i] += x * sides[0];
    dry[1][first + i] += x * sides[1];
  }
}

function fft(re, im, inverse) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len *= 2) {
    const angle = ((inverse ? 2 : -2) * Math.PI) / len, half = len / 2;
    for (let k = 0; k < half; k++) {
      const c = Math.cos(angle * k), s = Math.sin(angle * k);
      for (let i = k; i < n; i += len) {
        const r = re[i + half] * c - im[i + half] * s, m = re[i + half] * s + im[i + half] * c;
        re[i + half] = re[i] - r; im[i + half] = im[i] - m;
        re[i] += r; im[i] += m;
      }
    }
  }
}
// ConvolverNode scales its impulse by loudness. 0.55 is the send level of ensemble.ts.
let power = 0;
for (const ch of [0, 1]) for (const v of impulse.getChannelData(ch)) power += v * v;
const scale = (0.55 * 0.00125 * (44100 / rate)) / Math.sqrt(power / (2 * impulse.length));
const n = 2 ** Math.ceil(Math.log2(size + impulse.length));
const mix = dry.map((data, ch) => {
  const a = new Float64Array(n), b = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n);
  a.set(data);
  c.set(impulse.getChannelData(ch));
  fft(a, b);
  fft(c, d);
  for (let i = 0; i < n; i++) [a[i], b[i]] = [a[i] * c[i] - b[i] * d[i], a[i] * d[i] + b[i] * c[i]];
  fft(a, b, true);
  return data.map((v, i) => v + (a[i] / n) * scale);
});
const db = (v) => (20 * Math.log10(v + 1e-9)).toFixed(1);
function level(name, [l, r], from = 0, to = size) {
  let peak = 0, sum = 0;
  for (let i = from; i < to; i++) {
    peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
    sum += (l[i] ** 2 + r[i] ** 2) / 2;
  }
  console.log(`${name}: ortalama ${db(Math.sqrt(sum / (to - from)))} dB, tepe ${db(peak)} dB`);
}
level('Müzik', mix, 0, Math.min(size, Math.round(arenaDuration * rate)));

if (fight) {
  const kits = [{ woman: false, shield: false }, { woman: true, shield: true }];
  const samples = {};
  const load = (name) => {
    const file = new URL(`../../src/sound/${name}.mp3`, import.meta.url);
    const { stdout } = spawnSync('ffmpeg', ['-v', 'error', '-i', '-', '-f', 'f32le', '-ac', '2', '-ar', String(rate), '-'], { input: readFileSync(file), maxBuffer: 1 << 28 });
    return new Float32Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + stdout.length));
  };
  const blows = [
    { target: 1, amount: 8, type: 'blade' }, { target: 0, amount: 0, type: 'block' },
    { target: 1, amount: 8, type: 'blade', heavy: true }, { target: 1, amount: 0, type: 'block' },
    { target: 0, amount: 8, type: 'blade', heavy: true },
  ];
  for (let t = 4, i = 0; t < seconds - 2; t += 2.7, i++)
    for (const c of cues(blows[i % blows.length], kits, () => 0.5)) {
      const s = (samples[c.sound] ??= load(c.sound)), start = Math.round(t * rate);
      for (let k = 0; start + k < size; k++) {
        const j = Math.floor(k * c.rate) * 2;
        if (j + 1 >= s.length) break;
        mix[0][start + k] += s[j] * c.gain;
        mix[1][start + k] += s[j + 1] * c.gain;
      }
    }
  level('Müzik ve dövüş', mix);
}
// The game plays both at the same volume slider. Half scale leaves headroom in the file.
const pcm = new Float32Array(size * 2);
for (let i = 0; i < size; i++) { pcm[2 * i] = mix[0][i] * 0.5; pcm[2 * i + 1] = mix[1][i] * 0.5; }
const video = out.endsWith('.mp4');
const args = ['-y', '-v', 'error', '-f', 'f32le', '-ac', '2', '-ar', String(rate), '-i', '-'];
if (video) args.push('-f', 'lavfi', '-i', 'color=c=black:s=320x180:r=5', '-shortest', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k');
else if (out.endsWith('.mp3')) args.push('-b:a', '192k');
const run = spawnSync('ffmpeg', [...args, out], { input: Buffer.from(pcm.buffer) });
if (run.status) throw Error(String(run.stderr));
console.log(out, seconds.toFixed(1), 'sn');
