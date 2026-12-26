// Source timeline shared by the drill viewer and the game.
export type Drill = 'quick' | 'heavy' | 'parry';
export type Strike = { side: 0 | 1; kind: 'thrust' | 'cut' | 'riposte'; hit: number };
export const drills: Record<Drill, { duration: number; strikes: Strike[] }> = {
  quick: { duration: 1.32, strikes: [{ side: 0, kind: 'thrust', hit: 0.48 }] },
  heavy: { duration: 1.96, strikes: [{ side: 0, kind: 'cut', hit: 0.88 }] },
  parry: {
    duration: 2.48,
    strikes: [
      { side: 1, kind: 'cut', hit: 0.84 },
      { side: 0, kind: 'riposte', hit: 1.57 },
    ],
  },
};
