/** Fight rules that do not touch the save or the page. Everything here is public: the committed move never comes in. */
export const fullPoise = 3;
export const fullCrowd = 5;
export const finisherCost = 2;
/** Share of full health at which a hard blow knocks the helmet off. Only the picture changes. */
export const helmetLoss = 0.35;

/** Armour points of each item by slot and level: weapon, body, helmet, wrist, boots, shield. */
export const plating = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0, 6, 12, 19, 27, 36, 46, 58],
  [0, 4, 9, 14, 19, 25, 32, 40],
  [0, 2, 5, 8, 11, 14, 18, 22],
  [0, 3, 7, 10, 14, 18, 23, 28],
  [0, 5, 10, 15, 21, 27, 34, 42],
];
export const platesOf = (gear: number[]) => gear.reduce((sum, item, slot) => sum + (plating[slot][item] ?? 0), 0);

/** What each weapon does besides its attack, by level. */
export const traits = [
  '',
  'Art arda hızlı vuruş +%20 hasar',
  'Savuşturma karşılığı +%35 hasar',
  'Kritik vuruş dengeyi de sarsar',
  'Ağır vuruş dengeyi bir kat fazla sarsar',
  'Art arda hızlı vuruş +%30 hasar',
  'Savuşturma karşılığı +%50 hasar',
  'Ağır ve kritik vuruş dengeyi bir kat fazla sarsar',
];
/** One rule of its own for every rival. */
export const quirks = [
  'Acemi. Özel numarası yok.',
  'Ağır vurdukça yorulur, gard alınca toparlanır.',
  'Gardına iki ağır darbe inerse kalkanı kırılır.',
  'Dengesi tamken hızlı vuruşu %20 daha sert.',
  'Her üçüncü turda notları yanıltır.',
  'Canı yarıya inince tarz değiştirir.',
];

/** How far a completed exchange shakes each side. Move 0 quick, 1 heavy, 2 parry, 5 bash, 6 whirl, 7 sand. */
export function shaken(move: number, plan: string, weapon = 0, critical = false) {
  const fast = plan === 'l' || plan === 'p';
  let foe = 0,
    hero = 0;
  if (move === 0) {
    if (fast) foe = 1;
    if (plan === 'h') hero = 1;
  } else if (move === 1) {
    if (plan === 'g') foe = 2;
    if (fast) hero = 1;
    if (foe && (weapon === 4 || weapon === 7)) foe++;
  } else if (move === 2) {
    if (plan === 'h') foe = 2;
    if (fast) hero = 1;
  }
  // Shield bash, whirl and sand.
  if (move === 5 && plan !== 's') foe = 2;
  if (move === 6 && plan === 'g') foe = 1;
  if (move === 7 && plan !== 's') foe = 1;
  if (critical && (weapon === 3 || weapon === 7) && plan !== 's') foe++;
  return { foe, hero };
}
/** The stands like variety and a well read answer, never the same blow twice. */
export function excitement(crowd: number, move: number, last: number | undefined, read: boolean) {
  if (move === 3) return crowd;
  const change = (last === undefined ? 0 : last === move ? -1 : 1) + Number(read);
  return Math.max(0, Math.min(fullCrowd, crowd + change));
}

const after: Record<string, string> = {
  l: 'Hızlı vuruştan sonra',
  h: 'Ağır vuruştan sonra',
  g: 'Gard aldıktan sonra',
  p: 'Delici darbeden sonra',
};
const does: Record<string, string> = { l: 'hızlı vurur', h: 'ağır vurur', g: 'gard alır', p: 'delici vurur' };
/** A tendency read from the pool of possible moves. `level` 1 names it, 2 also gives its odds. */
export function tendency(pool: string, previous: string | undefined, level: number, lie = false) {
  if (!level) return 'Alışkanlığını henüz çözmedin.';
  const count = (m: string) => pool.split(m).length - 1;
  const order = ['l', 'h', 'g', 'p'].filter(count).sort((a, b) => count(b) - count(a));
  const shown = lie ? order.at(-1)! : order[0];
  const odds = level > 1 && !lie ? ' (%' + Math.round((count(shown) * 100) / pool.length) + ')' : '';
  return (after[previous ?? ''] ?? 'Açılışta') + ' çoğunlukla ' + does[shown] + odds + '.';
}
