import type { Note, Voice } from './score.ts';

// Kızıl Kum · Mi frigyen, 4/4. Bir adım bir sekizlik.
export const step = 60 / (100 * 2);
const chords = {
  e: [40, 47, 52, 55],
  f: [41, 48, 53, 57],
  d: [38, 45, 50, 53],
  a: [33, 40, 45, 48],
  c: [36, 43, 48, 52],
  g: [43, 50, 55, 59],
};

// Ölçü içindeki giriş, perde ve süre. Borunun sustuğu yerde lavta öne çıkar.
type Bar = [keyof typeof chords, ...[number, number, number][]];
const call: Bar[] = [
  ['e', [0, 59, 1.6], [2, 60, 0.8], [3, 59, 2.4], [6, 55, 1.3]],
  ['f', [0, 57, 2.6], [3, 53, 1.6], [5, 52, 0.8], [6, 53, 1.6]],
  ['e', [0, 52, 3.6]],
  ['d', [2, 50, 1.5], [4, 53, 1.6], [6, 57, 1.6]],
];
const bars: Bar[] = [
  ...call,
  ['e', [0, 59, 1.6], [2, 60, 0.8], [3, 59, 2.4], [6, 55, 1.3]],
  ['a', [0, 57, 3.2], [4, 60, 1.6], [6, 57, 1.5]],
  ['f', [0, 53, 2.8], [3, 55, 0.8], [4, 53, 1.7]],
  ['e', [0, 52, 3.8]],

  ['a', [1, 52, 0.8], [2, 57, 1.7], [4, 60, 2.5]],
  ['g', [0, 62, 3.5], [5, 60, 0.8], [6, 59, 1.5]],
  ['c', [0, 55, 2.6], [3, 52, 2.8]],
  ['d'],
  ['a', [1, 52, 0.8], [2, 57, 1.7], [4, 60, 2.6]],
  ['d', [0, 62, 1.7], [2, 64, 0.8], [3, 62, 2.4], [6, 57, 1.5]],
  ['f', [0, 60, 3.4], [4, 57, 1.6], [6, 53, 1.6]],
  ['e', [0, 52, 4.5]],

  // Lavta aynı çağrıyı devralır, boru alttan cevap verir.
  ...call.slice(0, 3),
  ['e', [3, 47, 3.5]],
  ['c', [0, 55, 1.6], [2, 57, 0.8], [3, 55, 2.4], [6, 52, 1.4]],
  ['d', [0, 53, 2.5], [3, 50, 2.7]],
  ['f', [0, 53, 3.5], [5, 57, 2.4]],
  ['e', [0, 59, 3.6], [6, 55, 0.8], [7, 57, 0.8]],

  ...call,
  ['a', [0, 60, 2.5], [3, 59, 0.8], [4, 57, 2.7]],
  ['g', [0, 55, 1.7], [2, 59, 1.7], [4, 62, 2.6]],
  ['f', [0, 60, 2.6], [3, 57, 1.7], [5, 53, 2.4]],
  ['e', [0, 52, 3.6], [6, 55, 0.8], [7, 57, 0.8]],
];
export const arenaDuration = bars.length * 8 * step;

export function arenaScore() {
  const notes: Note[] = [];
  bars.forEach(([chord, ...melody], bar) => {
    const add = (voice: Voice, key: number, pos: number, span: number, level: number) => {
      notes.push({ voice, key, at: (bar * 8 + pos) * step, length: span * step, level });
    };
    const [root, fifth, octave, third] = chords[chord];
    const soft = bar >= 16 && bar < 22;
    const plucked = soft && bar !== 19;
    const lift = (bar >= 8 && bar < 15) || (bar >= 24 && bar < 31);
    for (const [pos, key, span] of melody) {
      if (plucked) add('lute', key + 12, pos + 0.04, span, 0.264);
      else add('horn', key, pos + 0.03, span, span < 1 ? 0.21 : pos ? 0.252 : 0.29);
    }

    add('bass', root, 0, soft ? 5.6 : 3.6, 0.34);
    if (!soft) add('bass', bar % 2 ? fifth : octave, 4, 2.8, 0.235);
    add('lute', fifth, 1.03, 1.7, 0.19);
    add('lute', octave, 2.55, 1.35, 0.145);
    if (lift) add('lute', fifth, 3.53, 0.85, 0.12);
    if ((melody.at(-1)?.[0] ?? 0) < 2) {
      add('lute', third, 4.04, 1.4, 0.26);
      add('lute', fifth + 12, 5.52, 1.3, 0.205);
      add('lute', third, 7.02, 0.92, 0.19);
    } else {
      add('lute', third, 5.04, 1.7, 0.19);
      if (!soft) add('lute', octave, 6.55, 1.35, 0.155);
    }

    add('tabor', 0, 0, 2.25, soft ? 0.205 : 0.345);
    if (!soft) {
      add('drum', 0, 2.04, 1.25, 0.145);
      if (lift || bar % 2) add('tabor', 0, 3.5, 1.2, 0.14);
    }
    add('tabor', 0, 4, 2.1, soft ? 0.12 : 0.265);
    if (bar % 4 === 3) {
      add('drum', 0, 6.02, 1.1, 0.16);
      add('drum', 0, 7.5, 0.5, 0.115);
    } else if (!soft) add('drum', 0, 6.05, 1.2, lift ? 0.18 : 0.13);
  });
  return notes.sort((a, b) => a.at - b.at);
}
