import kilic from './kilic.mp3';
import kalkan from './kalkan.mp3';
import isabet from './isabet.mp3';
import erkek from './erkek.mp3';
import kadin from './kadin.mp3';
import type { Cue, Sound } from './blows';

const files: Record<Sound, string> = { kilic, kalkan, isabet, erkek, kadin };
/** Recorded fight sounds on the music's audio context. A file that fails to open stays silent. */
export function bank(ctx: AudioContext) {
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(ctx.destination);
  const samples = new Map<string, AudioBuffer>();
  for (const [name, url] of Object.entries(files))
    fetch(url)
      .then((r) => r.arrayBuffer())
      .then((data) => ctx.decodeAudioData(data))
      .then((sample) => samples.set(name, sample))
      .catch((error) => console.warn('Ses açılamadı: ' + name, error));
  function play(list: Cue[], time: number) {
    for (const { sound, gain, rate, pan } of list) {
      const sample = samples.get(sound);
      if (!sample) continue;
      const source = ctx.createBufferSource(),
        level = ctx.createGain(),
        spatial = ctx.createStereoPanner();
      source.buffer = sample;
      source.playbackRate.value = rate;
      level.gain.value = gain;
      spatial.pan.value = pan;
      source.connect(level).connect(spatial).connect(out);
      source.start(time);
    }
  }
  return { play, volume: out.gain };
}
