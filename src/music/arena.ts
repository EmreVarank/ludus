import type { Note, Voice } from './score.ts';

// Kum ve Tunç · 4/4, 114 BPM. The drum and bass split eight quavers into 3+3+2.
// Open fifths leave the horn free to lean into the minor second above D.
export const step = 60 / (114 * 2);
const roots = {
  d: [38, 45, 50, 53, 57],
  e: [39, 46, 51, 55, 58],
  g: [43, 50, 55, 58, 62],
  c: [36, 43, 48, 51, 55],
  b: [34, 41, 46, 50, 53],
  a: [33, 40, 45, 49, 52],
};
// Each phrase is a sequence of [offset, pitch, span] in eighth notes.
type Bar = [keyof typeof roots, ...[number, number, number][]];
const call: Bar[] = [
  ['d', [0, 50, 1.35], [2.5, 50, 0.45], [3, 57, 2.35], [6, 53, 1.5]],
  ['e', [0, 51, 4.5], [6, 55, 1.4]],
  ['d', [0, 53, 1.5], [2, 51, 0.85], [3, 50, 3.55]],
  ['c'],
  ['g', [0, 50, 1.1], [1.5, 50, 0.4], [2, 55, 1.4], [4, 58, 3.2]],
  ['b', [0, 62, 2.4], [3, 60, 1.65], [5, 58, 0.95], [6, 53, 1.5]],
  ['a', [0, 57, 4.6], [6, 52, 0.75], [7, 49, 0.75]],
  ['d', [0, 50, 2.25]],
];
const charge: Bar[] = [
  ['d', [0, 62, 2.3], [3, 57, 1.65], [5, 53, 0.95], [6, 57, 1.3]],
  ['e', [0, 58, 1.5], [2, 55, 0.6], [3, 51, 2.35]],
  ['c', [1, 48, 0.65], [2, 51, 0.72], [3, 55, 2.6], [6, 60, 1.4]],
  ['d', [0, 57, 4.6]],
  ['b', [0, 53, 0.8], [1, 58, 1.7], [3, 62, 2.6]],
  ['g', [0, 58, 2.25], [3, 55, 1.8], [6, 50, 1.55]],
  ['e', [0, 51, 4.7]],
  ['a', [0, 52, 2.3], [3, 49, 1.5], [6, 45, 1.1]],
];
const bars: Bar[] = [
  ...call,
  ...charge,
  ['d'],
  ['d'],
  ['c'],
  ['e'],
  ['g'],
  ['b'],
  ['e', [3, 55, 2.55]],
  ['a', [0, 57, 5.65]],
  ...call.slice(0, 4),
  ['b', [0, 58, 2.5], [3, 53, 1.5], [5, 50, 2.2]],
  ['e', [0, 51, 1.25], [2, 55, 0.85], [3, 58, 1.3], [5, 63, 2.8]],
  ['d', [0, 62, 3.55], [4, 57, 1.6], [6, 53, 1.35]],
  ['a', [0, 52, 3.8]],
];
export const arenaDuration = bars.length * 8 * step;

export function arenaScore() {
  const notes: Note[] = [];
  bars.forEach(([chord, ...calls], bar) => {
    const add = (voice: Voice, key: number, pos: number, span: number, level: number) => {
      notes.push({ voice, key, at: (bar * 8 + pos) * step, length: span * step, level });
    };
    const [root, fifth, octave, third, top] = roots[chord];
    const quiet = bar >= 16 && bar < 22;
    const build = (bar >= 8 && bar < 16) || bar >= 22;
    const turn = bar % 4 === 3;
    for (const [at, key, length] of calls) add('horn', key, at + 0.04, length, at === 0 ? 0.36 : 0.298);
    add('bass', root, 0, quiet ? 6.5 : 2.6, 0.385);
    if (!quiet) {
      add('bass', bar % 2 ? fifth : root, 3, 2.25, 0.29);
      if (!turn) add('bass', octave, 6, 1.4, 0.24);
    }
    const riff =
      bar % 2
        ? [octave, fifth, octave, third, top, third, fifth, octave]
        : [fifth, octave, fifth, top, third, octave, fifth, third];
    riff.forEach((key, i) => {
      if ((turn && i >= 5) || (!build && i === 1)) return;
      const accent = i === 0 || i === 3 || i === 6;
      add(
        'lute',
        key,
        i + 0.035 + 0.015 * Math.sin(bar + i * 3),
        accent ? 1.8 : 0.94,
        accent ? 0.265 : 0.162,
      );
      if (quiet || !calls.length) {
        if (accent || i === 5) add('lyre', key + 12, i + 0.068, 2.45, accent ? 0.265 : 0.173);
      } else if (build && (i === 3 || i === 6)) add('lyre', key + 12, i + 0.07, 1.1, 0.13);
    });
    add('tabor', 0, 0, 2.4, quiet ? 0.24 : 0.41);
    if (quiet) {
      add('rim', 0, 4.04, 0.7, 0.127);
      return;
    }
    add('drum', 0, 2.02, 1.2, 0.21);
    add('tabor', 0, 3, 2.2, 0.325);
    add('rim', 0, 4.04, 0.65, 0.175);
    if (build) add('drum', 0, 5.5, 1, 0.165);
    if (turn) {
      for (const i of [6, 6.5, 7, 7.5]) add('drum', 0, i, 0.75, 0.14 + 0.072 * (i - 6));
    } else {
      add('tabor', 0, 6, 1.9, 0.276);
      if (bar % 2) add('rim', 0, 7.03, 0.6, 0.118);
    }
    for (const i of [1, 3, 5, 7]) add('brush', 0, i + 0.032, 0.5, build ? 0.067 : 0.042);
  });
  return notes.sort((a, b) => a.at - b.at);
}
