// What single people think of the player, from -5 to 5. The city as a whole judges in karma.ts.
import { people, type PersonKey, type Touch } from './people.ts';
export type Ties = Partial<Record<PersonKey, number>>;
export const limit = 5;
/** From here on somebody takes the player's side, or shuts the door, whatever the city says. */
export const firm = 3;
export const rivals: PersonKey[] = ['niko', 'boran', 'darius', 'selene', 'umbra', 'aurelius'];
export const smith = (slot: number): PersonKey => (slot ? 'rufus' : 'bruno');
export const feeling = (n: number) => (n >= firm ? 'Yanında' : n > 0 ? 'Seviyor' : n <= -firm ? 'Küs' : n < 0 ? 'Kırgın' : 'Tanıyor');
export function change(ties: Ties, touch: Touch) {
  const after = { ...ties };
  for (const [key, by] of Object.entries(touch) as [PersonKey, number][])
    after[key] = Math.max(-limit, Math.min(limit, (after[key] ?? 0) + by));
  return after;
}
export const told = (touch: Touch = {}) =>
  Object.entries(touch).map(([key, by]) => people[key as PersonKey].name + (by > 0 ? ' seni sevdi +1' : ' sana kırıldı −1'));
/** What the feeling does, in the words of the friends list. */
export function meaning(key: PersonKey, n: number): string {
  const { group } = people[key],
    more = n > 0;
  if (key === 'rufus' || key === 'bruno')
    return (
      '%' + 2 * Math.abs(n) + (more ? ' daha ucuz satar' : ' daha pahalı satar') +
      (n >= firm ? ', en iyi parçalarını senden saklamaz' : n <= -firm ? ', tanrısal parçaları satmaz' : '')
    );
  if (group === 'shop') return Math.abs(n) + ' altın ' + (more ? 'az alır' : 'fazla alır') + (more ? '' : ', yakınlaşmak istemez');
  if (group === 'rival') return more ? 'Karşına dengesi eksik çıkar.' : 'Sana %10 daha sert vurur.';
  return more ? 'Seni görünce yer açar.' : 'Seninle sohbet etmez.';
}
export const known = (ties: Ties = {}) =>
  (Object.entries(ties) as [PersonKey, number][]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
