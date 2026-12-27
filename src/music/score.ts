// Avluda Akşam — 6/8, dotted quarter = 66. Times below are in eighth notes.
export const pulse = 60 / (66 * 3);
export type Voice = 'bass' | 'lute' | 'lyre' | 'pipe' | 'drum' | 'rim' | 'brush' | 'horn' | 'tabor';
export type Note = { voice: Voice; key: number; at: number; length: number; level: number };
export type Setting = 'city' | 'night' | 'arena';
export const mixes = {
  city: { strings: 1, lead: 1, rhythm: 1 },
  night: { strings: 0.82, lead: 0.7, rhythm: 0.14 },
  arena: { strings: 0.284, lead: 0.287, rhythm: 0.322 },
};
const voicings = {
  d: [38, 50, 57, 62, 65],
  c: [36, 52, 55, 60, 64],
  g: [35, 50, 55, 59, 62],
  a: [33, 50, 53, 57, 62],
  b: [34, 50, 53, 58, 62],
  f: [41, 48, 53, 57, 60],
  e: [40, 48, 55, 60, 64],
  m: [33, 48, 52, 57, 60],
  h: [43, 50, 55, 58, 62],
  s: [33, 52, 57, 62, 64],
};
type Harmony = keyof typeof voicings;
// Pitch / duration pairs. Zero leaves space for the other player.
type Bar = [Harmony, ...number[]];
const theme: Bar[] = [
  ['d', 69, 1.5, 65, 0.5, 64, 1, 62, 2, 57, 1],
  ['c', 60, 2, 64, 1, 67, 2, 64, 1],
  ['g', 62, 1, 59, 1, 62, 1, 67, 2, 69, 1],
  ['a', 65, 3, 0, 1, 64, 1, 62, 1],
  ['b', 65, 1.5, 62, 0.5, 58, 1, 60, 1, 62, 2],
  ['f', 60, 1, 57, 2, 0, 1, 60, 1, 65, 1],
  ['c', 67, 2, 64, 1, 60, 1, 64, 1, 62, 1],
  ['d', 62, 3, 0, 3],
];
const answer: Bar[] = [
  ['f', 0, 1, 65, 1, 67, 1, 69, 2, 72, 1],
  ['e', 71, 1, 67, 2, 0, 1, 64, 2],
  ['h', 70, 2, 69, 1, 67, 1, 62, 2],
  ['d', 65, 2, 64, 1, 62, 3],
  ['m', 64, 1.5, 60, 0.5, 57, 1, 60, 2, 64, 1],
  ['g', 62, 1, 59, 1, 62, 1, 67, 3],
  ['b', 65, 1, 62, 1, 65, 1, 69, 1, 70, 2],
  ['s', 69, 2, 64, 1, 0, 2, 57, 1],
];
const bars: Bar[] = [
  ...theme,
  ...theme.slice(0, 6),
  ['m', 64, 2, 60, 1, 57, 2, 60, 1],
  ['d', 62, 4, 0, 2],
  ...answer,
  ...theme.slice(0, 5),
  ['c', 64, 1, 67, 2, 0, 1, 64, 1, 60, 1],
  ['d', 62, 2, 69, 1, 65, 1, 64, 2],
  ['d', 62, 3, 0, 3],
];
export const duration = bars.length * 6 * pulse;

export function score() {
  const notes: Note[] = [];
  bars.forEach(([chord, ...phrase], bar) => {
    const add = (voice: Voice, key: number, at: number, length: number, level: number) => {
      notes.push({ voice, key, at: (bar * 6 + at) * pulse, length: length * pulse, level });
    };
    const [bass, low, mid, high, top] = voicings[chord];
    const end = bar % 8 === 7;
    add('bass', bass, 0, 5.9, 0.39);
    const pattern = bar % 2 ? [mid, high, top, low, mid, high] : [low, mid, high, top, mid, high];
    pattern.forEach((key, i) => {
      if ((end && i > 3) || (bar % 4 === 2 && i === 1)) return;
      add('lute', key, i + 0.038 + 0.022 * Math.sin(bar * 17 + i * 5), 3.8, i % 3 === 0 ? 0.225 : 0.135);
    });
    const pipe = (bar >= 8 && bar < 12) || (bar >= 16 && bar < 20) || (bar >= 26 && bar < 29);
    let pos = 0;
    for (let j = 0; j < phrase.length; j += 2) {
      const key = phrase[j],
        span = phrase[j + 1];
      if (key)
        add(
          pipe ? 'pipe' : 'lyre',
          key,
          pos + 0.025,
          pipe ? span * 0.96 : span + 1.4,
          (pipe ? 0.345 : 0.315) * (pos % 3 === 0 ? 1 : 0.82),
        );
      pos += span;
    }
    if (pos !== 6) throw Error('Eksik ölçü: ' + bar);
    if (end && bar !== 31) {
      add('lyre', mid, 4, 2, 0.21);
      add('lyre', high, 5, 2, 0.27);
    }
    add('drum', 0, 0, 1.5, 0.27);
    if (end) return;
    add('rim', 0, 3.03, 0.7, 0.125);
    if (bar % 4 === 2) add('drum', 0, 4.5, 1, 0.125);
    if (bar >= 4 && bar < 30)
      for (const i of [1, 2, 4, 5]) add('brush', 0, i + 0.05, 0.45, i % 3 === 2 ? 0.047 : 0.024);
  });
  return notes.sort((a, b) => a.at - b.at);
}
