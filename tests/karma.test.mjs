import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deed, place, side, standing, steps, toTrust } from '../src/karma.ts';
import * as R from '../src/rules.ts';
import { scene, idle } from '../src/tavern/patrons.ts';
import { street } from '../src/city/life.ts';

const { s } = R;
const set = (love, more = {}) => Object.assign(s, R.newGame(), { created: true, hp: 150, love, ...more });

test('İyilik ve kötülük üçer basamaktır ve çubukta sırayla ilerler', () => {
  assert.deepEqual([-40, -39, -15, -14, -8, -7, 0, 7, 8, 15, 40, 9000].map(side), [-3, -2, -2, -1, -1, 0, 0, 0, 1, 2, 3, 3]);
  assert.equal(new Set(steps.map((x) => x.name)).size, 7);
  let last = -1;
  for (let love = -70; love <= 70; love++) {
    const at = place(love);
    assert.ok(at >= last && at >= 0 && at <= 100);
    last = at;
  }
  assert.deepEqual([place(-1e9), place(0), place(1e9)], [0, 50, 100]);
  assert.deepEqual([deed(5), deed(-5)], ['+5 iyilik', '+5 kötülük']);
});
test('Kötü adla en iyi metaller satılmaz, iyilikle kapı yeniden açılır', () => {
  for (const [love, best] of [[0, 7], [-8, 6], [-15, 5], [-40, 4]]) {
    set(love, { rank: 18 });
    assert.deepEqual([1, 2, 3, 4, 5, 6, 7].filter((i) => R.onSale(i, 1)).at(-1), best);
    if (love) {
      s.love += toTrust(love);
      assert.ok(R.onSale(best + 1, 1), love + ' için söylenen iyilik kapıyı açmalı');
    }
  }
  // Neither a good name nor a bad one opens a metal before its league.
  set(100, { rank: 0 });
  assert.ok(!R.onSale(5, 1));
});
test('Ad kötüleştikçe fiyat artar, haydut korkutur ve daha çok kapı parası toplar', () => {
  const prices = [-40, -15, -8, 0, 8, 15, 40].map((love) => (set(love), R.price(1, 4)));
  assert.deepEqual(prices, prices.toSorted((a, b) => b - a));
  assert.equal(new Set(prices).size, 7);
  const start = (love, more) => (set(love, { fame: 200, rank: 3, ...more }), R.begin(), [s.fight.focus, R.poise()[1], R.gatePay()]);
  assert.deepEqual(start(0), [3, 3, 40]);
  assert.deepEqual(start(15), [4, 3, 40]);
  assert.deepEqual(start(-15), [3, 2, 50]);
  assert.deepEqual(start(-40), [3, 2, 60]);
  assert.equal(start(-40, { fates: Array(6).fill(1) })[1], 2, 'korku ile minnet üst üste binmez');
});
test('Sabah hediyesi yalnız uçlarda gelir', () => {
  for (const [love, salve, gold] of [[39, 0, 0], [40, 1, 0], [-39, 0, 0], [-40, 0, 15]]) {
    set(love);
    const before = [s.salve, s.gold];
    assert.equal(R.dawn().length, Number(!!(salve || gold)));
    assert.deepEqual([s.salve - before[0], s.gold - before[1]], [salve, gold]);
  }
});
test('Yabancılar hayduttan kaçar, tanıyanlar konuşmayı sürdürür, meydan tenhalaşır', () => {
  set(0, { energy: 5 });
  assert.ok(scene(3));
  s.love = -15;
  assert.equal(scene(3), null);
  assert.match(idle(3), /uzak dur/);
  s.tavern = { picks: [[], [], [], [0]], days: [0, 0, 0, 0] };
  s.day = 5;
  assert.ok(scene(3));
  for (const night of [false, true]) assert.ok(street(0, night, 0, false, 1, true).length < street(0, night, 0, false).length);
});
test('Yeni ad günlüğe bir kez yazılır', () => {
  set(6);
  R.applyReward({ love: 1 });
  assert.equal(s.log.filter((l) => l.includes('Halk artık')).length, 0);
  R.applyReward({ love: 5 });
  assert.match(s.log[0], new RegExp(standing(12).name));
});
