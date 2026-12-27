import { pathToFileURL } from 'node:url';
import { s, newGame, rival, foes, maxHp, gain, price, power, begin, resolveTurn, options, poise } from '../src/rules.ts';
import { terms, unarmoured } from '../src/terms.ts';

// --term=N plays every match under those terms.
const term = Number(process.argv.find((a) => a.startsWith('--term='))?.slice(7) ?? 0);
if (!terms[term]) throw Error('Bilinmeyen sözleşme');

// --love=N gives the player a good or an evil name.
const love = Number(process.argv.find((a) => a.startsWith('--love='))?.slice(7) ?? 0);

// --perks=K walks path K (0 shield, 1 sword, 2 sand) with every point the level gives, and adds the new moves.
const way = process.argv.find((a) => a.startsWith('--perks='));
const learned = (level) => (way ? [0, 1, 2, 3].map((t) => Number(way.slice(8)) * 4 + t).slice(0, Math.floor(level / 2)) : undefined);

// Free overnight rest, first wins only, no work, quests, training or friendship bonuses.
const builds = [
  ['Güç', 0, [0]],
  ['Dengeli', 0, [0, 1, 3, 4, 0, 1]],
  ['Muhafız', 1, [1, 4, 0, 1, 3, 4]],
  ['Avcı', 2, [2, 0, 2, 1, 0]],
  ['Büyü', 1, [7, 0, 7, 1, 3]],
];
const shopping = [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [0, 2]];

export function scenarios() {
  const cases = [];
  for (const [label, origin, order] of builds) {
    Object.assign(s, newGame(), { created: true, origin, love });
    s.stat[origin]++;
    let next = 0, point = 0;
    for (let i = 0; i < foes.length; i++) {
      while (s.points > 0) {
        s.stat[order[point++ % order.length]]++;
        s.points--;
      }
      // Reserve one meal and the cost of replacing the previous fight's salve.
      s.day = i + 1;
      s.gold -= 10 + (i ? 18 : 0);
      s.meal = true;
      s.salve = 1;
      if (s.gold < 0) throw Error('Yetersiz bütçe');
      while (next < shopping.length) {
        const [slot, item] = shopping[next];
        const cost = price(slot, item);
        if (s.gold < cost) break;
        s.gold -= cost;
        s.owned[slot].push(item);
        s.gear[slot] = item;
        next++;
      }
      s.hp = maxHp();
      const opponent = rival();
      cases.push({ label, opponent, hero: structuredClone(s) });
      s.gold += opponent.gold;
      s.fame += (i + 1) * 10;
      gain(opponent.xp);
      s.rank++;
    }
  }
  return cases;
}

const quick = 0, heavy = 1, parry = 2, salve = 3, moon = 4;
const spend = (fallback) => () => s.fight.focus >= 3 ? heavy : fallback;
const canHeal = () => !s.fight.used && s.salve && s.hp <= maxHp() - 45;
const canCast = () => s.stat[7] && !s.fight.cast && s.fight.focus >= 2;
function withAid(policy) {
  return () => {
    if (canCast() && s.hp <= maxHp() - 8 - 4 * s.stat[7]) return moon;
    if (canHeal()) return salve;
    return policy();
  };
}

// A player's read of the rival, based on completed turns. No plan, next, odds or RNG access.
function adaptive() {
  const { previous, focus, hp } = s.fight;
  const i = s.rank % foes.length;
  if (canCast() && hp <= 15 + 5 * s.stat[7]) return moon;
  // A staggered rival cannot answer: finish, heal or catch a breath.
  if (s.fight.stagger) return focus >= 2 ? heavy : canHeal() ? salve : parry;
  if (previous === 'g' && hp <= power()) return quick;
  if (i < 2) {
    if (focus >= 3 && hp <= Math.ceil(power() * 1.85) + 4 * s.stat[3]) return heavy;
    if (canHeal()) return salve;
    return focus >= 3 ? heavy : parry;
  }
  if (i === 2) {
    if (previous === 'g') return quick;
    if (canHeal()) return salve;
    return focus >= 3 ? heavy : parry;
  }
  if (!previous) return i === 5 ? parry : quick;
  if (i === 5 && hp * 2 <= rival().hp) {
    if (previous === 'l') return parry;
    if (previous === 'h' || previous === 'g') return quick;
  }
  if (i === 4) {
    if (previous === 'g') return parry;
    if (previous === 'h') return quick;
  } else {
    if (previous === 'g' || (i === 5 && previous === 'l')) return quick;
    if (previous === 'l' || previous === 'p') return parry;
  }
  // A likely guard is a chance to break through, heal, or recover focus.
  if (focus >= 3 && hp <= Math.ceil(power() * 2.25) + 4 * s.stat[3]) return heavy;
  if (canHeal()) return salve;
  if (focus >= 3) return heavy;
  return canCast() ? moon : parry;
}
export const fixed = {
  hızlı: () => quick,
  savuştur: () => parry,
  'ağır/hızlı': spend(quick),
  'ağır/savuştur': spend(parry),
  'ağır/karma': () => s.fight.focus >= 3 ? heavy : s.fight.focus === 0 ? parry : quick,
  'hızlı+destek': withAid(() => quick),
  'ağır/hızlı+destek': withAid(spend(quick)),
  'ağır/savuştur+destek': withAid(spend(parry)),
};
// The new moves: spammed whenever they can be paid for, and used by a player who reads the rival.
const special = () => {
  const list = options();
  return [5, 6].find((i) => list[i] && s.fight.focus >= list[i][1] && (i !== 5 || s.gear[5]));
};
const reading = () => {
  const { focus, stagger, sand, previous } = s.fight;
  const choice = adaptive(), list = options();
  if (stagger) return choice;
  // Sand covers the turn on which the player would strike into a likely blow.
  if (list[7] && !sand && previous && (choice === quick || focus < 3) && choice !== salve) return 7;
  if (list[5] && s.gear[5] && choice === heavy && poise()[1] <= 2 && focus < 5) return 5;
  if (list[6] && choice === heavy && previous === 'g') return 6;
  return choice;
};
export const policies = {
  ...fixed,
  ...(way && {
    'özel/hızlı': () => special() ?? quick,
    'özel/savuştur': () => special() ?? parry,
    'özel/hızlı+destek': withAid(() => special() ?? quick),
  }),
  durumsal: way ? reading : adaptive,
};

// All primitive cycles of length 1–4. Keep different starting phases, drop exact repeats.
export function rotations() {
  const strategies = {};
  for (let length = 1; length <= 4; length++) {
    for (let code = 0; code < 3 ** length; code++) {
      const key = code.toString(3).padStart(length, '0');
      if ((key + key).indexOf(key, 1) < length) continue;
      const moves = Array.from(key, Number);
      for (const fallback of moves.includes(heavy) ? [quick, parry] : [quick]) {
        const name = key + '-' + fallback;
        const play = () => {
          const move = moves[(s.fight.turn - 1) % moves.length];
          return move === heavy && s.fight.focus < 3 ? fallback : move;
        };
        strategies[name] = play;
        strategies[name + '+'] = withAid(play);
      }
    }
  }
  return strategies;
}

// Pair trials across policies. Reserve a second draw even if the critical roll is skipped.
function generator(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let k = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    k ^= k + Math.imul(k ^ (k >>> 7), 61 | k);
    return ((k ^ (k >>> 14)) >>> 0) / 4294967296;
  };
}
export function trial({ hero }, policy, runs, seed) {
  let random, draw;
  let wins = 0, turns = 0, dull = 0;
  const roll = () => {
    draw++;
    return random();
  };
  for (let i = 0; i < runs; i++) {
    random = generator(seed + Math.imul(i, 0x9e3779b1));
    Object.assign(s, hero, { log: [], perks: learned(hero.level) });
    begin();
    if (term) Object.assign(s.fight, { term, ...(term === unarmoured && { plate: 0 }) });
    while (s.fight) {
      if (s.fight.turn > 150) throw Error('Dövüş bitmedi');
      draw = 0;
      if (!resolveTurn(policy(), roll)) throw Error('Geçersiz hamle');
      if (draw === 1) random();
      turns++;
    }
    wins += Number(s.result.win);
    dull += Number(!!s.result.dull);
  }
  return { wins, turns, dull };
}
function scores(scenario, strategies, runs, seed) {
  const result = {};
  for (const [name, policy] of Object.entries(strategies)) {
    const { wins } = trial(scenario, policy, runs, seed + scenario.opponent.i * 99991);
    result[name] = wins * 100 / runs;
  }
  return result;
}
export function measure(runs, seed, strategies = policies) {
  const rows = scenarios().map((scenario) => ({
    rakip: scenario.opponent.name,
    yapı: scenario.label,
    ...scores(scenario, strategies, runs, seed),
  }));
  const mean = foes.map(([rakip]) => {
    const group = rows.filter(r => r.rakip === rakip);
    const item = { rakip };
    for (const name of Object.keys(strategies))
      item[name] = group.reduce((a, r) => a + r[name], 0) / group.length;
    return item;
  });
  return { mean, rows };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const runs = Number(process.argv[2] ?? 1000), seed = Number(process.argv[3] ?? 42);
  if (!Number.isSafeInteger(runs) || runs < 1 || !Number.isSafeInteger(seed))
    throw Error('node scripts/balance.mjs [tekrar] [tohum] [--details | --cycles]');
  console.log('Tohum', seed, '· yapı başına tekrar', runs, '· galibiyet %');
  if (process.argv.includes('--cycles')) {
    const cycles = rotations();
    console.log(Object.keys(cycles).length, 'döngü · 0 hızlı, 1 ağır, 2 savuştur, - yedek, + destek');
    for (const scenario of scenarios().filter(({ opponent }) => opponent.i >= 3)) {
      const result = scores(scenario, cycles, runs, seed);
      const [best, rate] = Object.entries(result).sort((a, b) => b[1] - a[1])[0];
      console.log(scenario.opponent.name, scenario.label, best, rate.toFixed(1));
    }
  } else {
    const { mean, rows } = measure(runs, seed);
    const table = process.argv.includes('--details') ? rows : mean;
    console.log(Object.keys(table[0]).join(' | '));
    for (const row of table)
      console.log(Object.values(row).map(v => typeof v === 'number' ? v.toFixed(1) : v).join(' | '));
  }
}
