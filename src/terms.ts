/** Terms of a match, chosen before the gate opens. Everything here is public and free of the page. */
export interface Terms {
  name: string;
  rule: string;
  /** Shares of the usual purse and fame. */
  gold: number;
  fame: number;
  color: string;
}
export const terms: Terms[] = [
  { name: 'Olağan maç', rule: 'Ek kural yok.', gold: 1, fame: 1, color: '#8d2a1f' },
  { name: 'Gösteri maçı', rule: 'Coşku 3’ün altında biterse kesenin yarısı gider.', gold: 1.4, fame: 1.5, color: '#1d6a72' },
  { name: 'Zırhsız onur', rule: 'Zırh barın boş başlar, savunman işlemez.', gold: 1.25, fame: 2, color: '#51356f' },
  { name: 'Kanlı kum', rule: 'İki taraf da %25 sert vurur.', gold: 1.5, fame: 1.25, color: '#a8480f' },
  { name: 'Kısa gün', rule: '5. turdan sonra rakip her tur %15 daha sert vurur.', gold: 1.35, fame: 1.25, color: '#2f5b34' },
];
export const [plain, show, unarmoured, blood, dusk] = terms.keys();
/** The plain match is always there. The other two change with the day and the rival. */
export function offers(day: number, rank: number) {
  const special = terms.length - 1,
    first = (day + rank) % special;
  return [plain, 1 + first, 1 + ((first + 1 + (day % (special - 1))) % special)];
}
/** How much harder blows land under these terms. The player's own blows only grow on bloody sand. */
export const fury = (term: number, turn: number, rival: boolean) =>
  term === blood ? 1.25 : term === dusk && rival ? 1 + 0.15 * Math.max(0, turn - 5) : 1;
/** The purse and fame of a won match. A dull show costs half the purse. */
export function purse(term: number, gold: number, fame: number, crowd: number) {
  const t = terms[term],
    dull = term === show && crowd < 3;
  return { gold: Math.round(gold * t.gold * (dull ? 0.5 : 1)), fame: Math.round(fame * t.fame), dull };
}
