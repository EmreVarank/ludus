import type { Features, GameSave } from './model';
import type { Outfit } from './arena/scene.js';

export const tones = ['#f2b88a', '#d98b5b', '#b2653e', '#89452e', '#5b3025'];
export const tints = ['#28181a', '#60331c', '#a44322', '#d19b52', '#c6bab0'];
export const featureOptions = {
  face: ['Oval', 'Köşeli', 'İnce', 'Geniş'],
  tone: ['Açık', 'Buğday', 'Bronz', 'Esmer', 'Koyu'],
  tint: ['Kuzguni', 'Kestane', 'Bakır', 'Kumral', 'Kırçıl'],
  height: ['Kısa', 'Orta', 'Uzun'],
  build: ['İnce', 'Atletik', 'İri', 'Tıknaz'],
  beard: ['Tıraşlı', 'Kirli sakal', 'Gür sakal'],
};
export function normalizeFeatures(saved?: Partial<Features>, look = 0, hair = 0): Features {
  const f = {
    face: [1, 0, 3, 2][look] ?? 0,
    tone: look === 2 ? 3 : 1,
    tint: hair === 2 ? 2 : 0,
    height: 1,
    build: 1,
    beard: look === 2 ? 2 : 0,
  };
  for (const key of Object.keys(f) as (keyof Features)[]) {
    const n = saved?.[key];
    if (Number.isInteger(n) && n >= 0 && n < featureOptions[key].length) f[key] = n;
  }
  return f;
}
type Identity = Pick<GameSave, 'look' | 'hair' | 'features'>;
export function playerOutfit(s: GameSave, draft: Identity = s): Outfit {
  const { features: f, look, hair } = draft;
  const strength = Math.min(1, s.stat[0] / 9),
    vitality = Math.min(1, s.stat[1] / 10),
    speed = Math.min(1, s.stat[2] / 10);
  return {
    skin: tones[f.tone],
    hair: tints[f.tint],
    cut: hair,
    face: f.face,
    beard: f.beard,
    woman: look === 1 || look === 3,
    height: [0.89, 1, 1.105][f.height],
    build: [0.81, 1, 1.18, 1.12][f.build] + 0.085 * strength,
    waist: [0.84, 0.97, 1.1, 1.39][f.build] + 0.08 * vitality - 0.045 * speed,
    muscle: strength,
    agility: speed,
    dye: ['#ae251d', '#167d81', '#305595', '#753488'][look],
    metal: ['#805337', '#b16a2c', '#7795a1', '#536471', '#d3a052'][s.gear[1]],
    gold: s.gear[2] === 2 || s.gear[1] === 4 ? '#f4c870' : '#d3a052',
    gear: [...s.gear],
  };
}
// The six permanent challengers have fixed silhouettes and fighting kits across leagues.
const rivals: Outfit[] = [
  {
    skin: tones[2],
    face: 2,
    hair: tints[0],
    cut: 0,
    beard: 1,
    height: 0.86,
    build: 0.8,
    waist: 0.84,
    gear: [1, 0, 0, 1, 0, 0],
    dye: '#147f69',
    metal: '#7795a1',
    gold: '#b0c8d2',
  },
  {
    skin: tones[0],
    face: 3,
    hair: tints[2],
    cut: 3,
    beard: 2,
    height: 1.09,
    build: 1.31,
    waist: 1.51,
    gear: [5, 1, 0, 1, 1, 1],
    dye: '#9b411c',
    metal: '#a86a34',
    gold: '#f4c870',
  },
  {
    skin: tones[4],
    face: 1,
    hair: tints[0],
    cut: 0,
    beard: 2,
    height: 1.03,
    build: 1.17,
    waist: 1.12,
    gear: [2, 2, 1, 2, 1, 3],
    dye: '#1c4b9a',
    metal: '#536471',
    gold: '#b0c8d2',
  },
  {
    skin: tones[1],
    face: 0,
    hair: tints[3],
    cut: 2,
    beard: 0,
    woman: true,
    height: 1.075,
    build: 0.88,
    waist: 0.81,
    gear: [6, 3, 0, 2, 2, 1],
    dye: '#9a1836',
    metal: '#a86a34',
    gold: '#f4c870',
  },
  {
    skin: tones[3],
    height: 0.98,
    build: 0.93,
    waist: 0.85,
    gear: [3, 3, 3, 2, 2, 0],
    dye: '#48216c',
    metal: '#342e31',
    gold: '#b0c8d2',
  },
  {
    skin: tones[2],
    height: 1.145,
    build: 1.28,
    waist: 1.2,
    gear: [7, 4, 2, 2, 2, 2],
    dye: '#451538',
    metal: '#d3a052',
    gold: '#f4c870',
    crest: 0.405,
  },
];
export function rivalOutfit(i: number): Outfit {
  return { ...rivals[i], rival: i };
}
