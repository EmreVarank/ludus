// One line from villain to hero. `love` in the save is the place on it: above zero is good, below is evil.
// Three steps each way, both with something to gain, but only evil closes doors.
export const marks = [8, 15, 40];
export interface Standing {
  name: string;
  /** Percent off gear, negative is a surcharge. */
  deal: number;
  perks: string[];
}
const standings: Standing[] = [
  { name: 'Arenanın belası', deal: -25, perks: ['Platin ve üstü satılmaz', 'Zafer kapı parası +%50', 'Her sabah 15 altın haraç'] },
  { name: 'Haydut', deal: -15, perks: ['Elmas ve üstü satılmaz', 'Yeni dost edinemezsin', 'Rakip korkar, dengesi eksik başlar', 'Zafer kapı parası +%25'] },
  { name: 'Güvenilmez', deal: -8, perks: ['Tanrısal parçalar satılmaz'] },
  { name: 'Yeni yüz', deal: 0, perks: [] },
  { name: 'Sevilen', deal: 5, perks: [] },
  { name: 'Koruyucu', deal: 10, perks: ['Dövüşe +1 odakla başlarsın'] },
  { name: 'Halkın kahramanı', deal: 15, perks: ['Her sabah kapında 1 merhem'] },
];
export const side = (love: number) => {
  const step = marks.filter((m) => Math.abs(love) >= m).length;
  return love < 0 ? 0 - step : step;
};
export const standing = (love: number) => standings[side(love) + 3];
export const steps = standings.map((one, i) => ({ ...one, side: i - 3, from: i === 3 ? 0 : marks[Math.abs(i - 3) - 1] }));
/** The first metal the smiths keep from somebody they distrust. Gold and below stay open to everyone. */
export const withheld = (love: number) => (side(love) < 0 ? 8 + side(love) : Infinity);
export const shunned = (love: number) => side(love) <= -2;
export const feared = (love: number) => side(love) <= -2;
/** People also pay to see a villain fall. */
export const infamy = (love: number) => [1, 1, 1.25, 1.5][Math.max(0, -side(love))];
export const morning = (love: number) => ({ salve: Number(side(love) === 3), gold: side(love) === -3 ? 15 : 0 });
/** How far the good deeds are from the next open door, or 0. */
export const toTrust = (love: number) => (side(love) < 0 ? -marks[-side(love) - 1] - love + 1 : 0);
/** Place on the bar in percent. Every step is equally wide, whatever it costs. */
export function place(love: number) {
  const stops = [0, ...marks, 60],
    far = Math.min(60, Math.abs(love)),
    i = Math.min(3, stops.findLastIndex((m) => far >= m)),
    part = (i + (far - stops[i]) / (stops[i + 1] - stops[i])) / 4;
  return 50 + Math.sign(love) * part * 50;
}
export const deed = (v: number) => (v < 0 ? '+' + -v + ' kötülük' : '+' + v + ' iyilik');
