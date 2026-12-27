import { s, newGame, rival, foes, maxHp, gain, price, begin, gear, onSale } from '../src/rules.ts';
import { policies, trial } from './balance.mjs';

// How the four leagues play for somebody who spends the purses on better gear. First wins only, like
// balance.mjs, with a daily wage for food and salve. --old stops at the gear the game first shipped with,
// --wage=N adds N coins of work before every match.
const runs = Number(process.argv[2] ?? 60),
  seed = Number(process.argv[3] ?? 7);
const caps = process.argv.includes('--old') ? [4, 4, 2, 2, 2, 2] : gear.map((list) => list.length - 1);
const wage = Number(process.argv.find((a) => a.startsWith('--wage='))?.slice(7) ?? 0);
const order = [0, 1, 3, 4, 0, 1];

function shop() {
  for (;;) {
    // The cheapest next step in any slot keeps the whole set growing together.
    const steps = gear
      .map((_, t) => [t, s.gear[t] + 1])
      .filter(([t, i]) => i <= caps[t] && onSale(i, t))
      .sort((a, b) => price(...a) - price(...b));
    if (!steps.length || price(...steps[0]) > s.gold) return;
    const [t, i] = steps[0];
    s.gold -= price(t, i);
    s.owned[t].push(i);
    s.gear[t] = i;
  }
}
Object.assign(s, newGame(), { created: true, origin: 0 });
let point = 0;
console.log('lig · rakip · takım · durumsal % · en iyi sabit % · tur');
for (let rank = 0; rank < 24; rank++) {
  s.rank = rank;
  s.day = rank + 1;
  while (s.points > 0) {
    s.stat[order[point++ % order.length]]++;
    s.points--;
  }
  s.gold += wage;
  shop();
  s.meal = true;
  s.salve = 1;
  s.hp = maxHp();
  const opponent = rival(),
    hero = structuredClone(s);
  let best = [0, ''];
  for (const [name, play] of Object.entries(policies)) {
    if (name === 'durumsal') continue;
    const { wins } = trial({ hero }, play, runs, seed + rank * 9973);
    if (wins > best[0]) best = [wins, name];
  }
  const { wins, turns } = trial({ hero }, policies.durumsal, runs, seed + rank * 9973);
  Object.assign(s, structuredClone(hero));
  console.log(
    Math.floor(rank / 6) + 1, foes[rank % 6][0].padEnd(8), hero.gear.join(''), ((wins * 100) / runs).toFixed(0).padStart(4),
    ((best[0] * 100) / runs).toFixed(0).padStart(4), best[1].padEnd(22), (turns / runs).toFixed(1),
  );
  s.gold += opponent.gold;
  s.fame += (rank + 1) * 10;
  gain(opponent.xp);
}
