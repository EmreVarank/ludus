import { test } from 'node:test';
import assert from 'node:assert/strict';

const data = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  value: { getItem: (key) => data.get(key) ?? null, setItem: (k, v) => data.set(k, v) },
  configurable: true,
});
const game = await import('../src/rules.ts');
const { patrons, scene, answer, idle, seatGuests, mealPrice } = await import('../src/tavern/patrons.ts');
const { seats, route, blocked, spotBy, hides, door, counter } = await import('../src/tavern/layout.ts');
const { decodeSave } = await import('../src/save-format.ts');
const slots = game.gear.map((g) => g.length);

test('Müşteri kararı hatırlar ve ertesi gün ona göre konuşur', () => {
  for (const pick of [0, 1]) {
    game.resetSave();
    game.s.gold = 100;
    const first = scene(1);
    assert.equal(first.text, patrons[1].open[0]);
    assert.ok(answer(1, pick));
    assert.equal(scene(1), null, 'aynı gün ikinci hikâye yok');
    game.s.day++;
    game.s.energy = 6;
    assert.equal(scene(1).text, patrons[1].after[pick][0]);
    // The memory survives a reload.
    const loaded = decodeSave(JSON.stringify(game.s), slots);
    assert.deepEqual(loaded.tavern, game.s.tavern);
    assert.ok(answer(1, 1));
    game.s.day++;
    assert.equal(scene(1), null, 'hikâye bitince ödül tekrarlanmaz');
  }
});
test('Konuşma bir enerji harcar, yetersiz altın ve enerjiyle seçilemez', () => {
  game.resetSave();
  const { s } = game;
  s.gold = 0;
  s.energy = 1;
  const costly = patrons.findIndex((p) => p.open.slice(1).some((c) => c[1].gold < 0));
  const paid = patrons[costly].open.slice(1).findIndex((c) => c[1].gold < 0);
  const before = JSON.stringify(s);
  assert.equal(answer(costly, paid), null);
  assert.equal(JSON.stringify(s), before);
  assert.ok(answer(costly, 1 - paid));
  assert.equal(s.energy, 0);
  assert.equal(answer((costly + 1) % patrons.length, 0), null, 'enerji bitti');
  assert.equal(answer(0, 7), null);
});
test('Her müşterinin iki aşaması ve sonucu gözlenen iki seçeneği var', () => {
  for (const p of patrons)
    for (const [text, ...choices] of [p.open, ...p.after]) {
      assert.ok(text.length > 20 && choices.length === 2, p.name);
      for (const [label, effect, outcome] of choices) {
        assert.ok(label && outcome && Object.values(effect).some(Boolean), p.name);
        assert.ok(!('energy' in effect));
      }
    }
  assert.equal(new Set(patrons.map((p) => p.name)).size, patrons.length);
});
test('Livia ele verilirse sofrası pahalanır, telafi edilince eski fiyata döner', () => {
  game.resetSave();
  const tax = patrons.findIndex((p) => p.name === 'Tullus');
  assert.equal(mealPrice(), 10);
  answer(tax, 0);
  assert.equal(mealPrice(), 14);
  game.s.day++;
  answer(tax, 0);
  assert.equal(mealPrice(), 10);
  game.resetSave();
  answer(tax, 1);
  assert.equal(mealPrice(), 8);
});
test('Emekli lejyonerin ipucu yalnızca bilinen alışkanlığı söyler, planı ele vermez', () => {
  game.resetSave();
  const { s } = game;
  const lines = new Set();
  for (let i = 0; i < 6; i++) {
    s.rank = i;
    s.fight = null;
    const calm = idle(0);
    s.fight = { hp: 9, turn: 1, cast: false, focus: 1, words: '', used: false, plan: 'h', next: 'p' };
    assert.equal(idle(0), calm);
    assert.ok(calm.includes(game.rival().name));
    lines.add(calm);
  }
  s.fight = null;
  assert.equal(lines.size, 6);
});
test('Bozuk taverna kaydı reddedilir, alanı olmayan eski kayıt açılır', () => {
  const base = { ...game.newGame(), created: true, day: 3 };
  assert.equal(decodeSave(JSON.stringify(base), slots).tavern, undefined);
  for (const tavern of [
    null,
    [],
    { picks: [[0]], days: [] },
    { picks: [[2]], days: [1] },
    { picks: [[0, 1, 0]], days: [1] },
    { picks: [[0]], days: [4] },
    { picks: [[0]], days: [0] },
  ])
    assert.throws(() => decodeSave(JSON.stringify({ ...base, tavern }), slots), JSON.stringify(tavern));
});
test('Rastgele oturma kimseyi iki kez göstermez, gece gelenler oturanları yerinden kaldırmaz', () => {
  let seed = 3;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const seen = new Set();
  for (let k = 0; k < 40; k++) {
    const day = seatGuests(5, [], random);
    assert.equal(day.length, 5);
    const night = seatGuests(9, day, random);
    assert.equal(night.length, 9);
    assert.deepEqual(night.slice(0, 5), day);
    assert.equal(new Set(night.map((g) => g.patron)).size, 9);
    assert.equal(new Set(night.map((g) => g.seat)).size, 9);
    seen.add(JSON.stringify(day));
  }
  assert.ok(seen.size > 35);
});
test('Kapıdan her müşteriye ve bara yürünür, yol masadan geçmez', () => {
  for (const goal of [counter, ...seats.map(spotBy)]) {
    assert.ok(!blocked(goal.x, goal.z), JSON.stringify(goal));
    const path = route(door, goal);
    assert.ok(path.length > 1);
    const end = path.at(-1);
    assert.ok(Math.hypot(end.x - goal.x, end.z - goal.z) < 0.01);
    for (let i = 1; i < path.length; i++)
      for (let k = 0; k <= 40; k++) {
        const x = path[i - 1].x + ((path[i].x - path[i - 1].x) * k) / 40,
          z = path[i - 1].z + ((path[i].z - path[i - 1].z) * k) / 40;
        assert.ok(!blocked(x, z), `engel ${x} ${z}`);
      }
  }
  // The player stands where the guest can see them, not behind their back.
  for (const seat of seats.filter((s) => !s.stool)) {
    const p = spotBy(seat);
    const d = Math.hypot(p.x - seat.x, p.z - seat.z);
    assert.ok(d < 1.35, 'uzak');
    assert.ok(((p.x - seat.x) * Math.sin(seat.turn) + (p.z - seat.z) * Math.cos(seat.turn)) / d > -0.5, 'arkasında');
  }
  // The player must not hide the person they talk to.
  for (const seat of seats) assert.ok(!hides(spotBy(seat), seat), 'önünü kapatıyor ' + JSON.stringify(seat));
  // A tap on a table leads to the free floor beside it.
  const near = route(door, { x: seats[4].x, z: seats[4].z }).at(-1);
  assert.ok(!blocked(near.x, near.z));
});
