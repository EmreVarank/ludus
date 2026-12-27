/** Every rival brings an air of their own: haze over the stands, drifting motes and a rim of light. */
export interface Mood {
  /** Haze above and below, as CSS colours with alpha. */
  sky: string;
  dust: string;
  mote: string;
  /** Edge light on both fighters. */
  rim: number;
  /** Seconds a mote needs to cross. Less means more wind. */
  drift: number;
}
export const moods: Mood[] = [
  // Niko: salt mist from the harbour.
  { sky: '#0d5f6a8c', dust: '#5fb4b038', mote: '#d7fff6', rim: 0x7fe6df, drift: 13 },
  // Boran: mountain dust.
  { sky: '#6b2f108f', dust: '#c9742f42', mote: '#ffcb8a', rim: 0xffa765, drift: 10 },
  // Darius: the cold blue wall.
  { sky: '#14306f96', dust: '#4a78c23b', mote: '#cfe0ff', rim: 0x6ea4ff, drift: 16 },
  // Selene: wind and petals.
  { sky: '#7a1f4a7a', dust: '#e58fae33', mote: '#ffc4d6', rim: 0xff9fc4, drift: 6 },
  // Umbra: night in the middle of the day.
  { sky: '#1c0a3fc4', dust: '#4b237a66', mote: '#c9a2ff', rim: 0xa873ff, drift: 18 },
  // Aurelius: gold everywhere.
  { sky: '#8a5a0c70', dust: '#ffc74a40', mote: '#fff0a8', rim: 0xffd561, drift: 11 },
];
const motes = 14;
/** One still layer and a few motes that only the compositor moves. */
export function air(rival: number, calm: boolean) {
  const { sky, dust, mote, drift } = moods[rival];
  const el = document.createElement('div');
  el.className = 'mood';
  el.setAttribute('aria-hidden', 'true');
  el.style.background = `linear-gradient(${sky}, #0000 58%), linear-gradient(#0000 52%, ${dust} 74%, #0000)`;
  if (!calm)
    for (let i = 0; i < motes; i++) {
      const spot = document.createElement('i'),
        pick = (k: number) => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1,
        share = (k: number) => Math.abs(pick(k));
      const time = drift * (0.75 + 0.6 * share(1));
      spot.style.cssText = `top:${8 + 72 * share(2)}%;background:${mote};scale:${0.5 + share(3)};animation-duration:${time}s;animation-delay:${-time * share(4)}s`;
      el.append(spot);
    }
  return el;
}
