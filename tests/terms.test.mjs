import { test } from 'node:test';
import assert from 'node:assert/strict';
import { s, newGame, begin, options, resolveTurn, rival, power, armor, maxPlate, plate } from '../src/rules.ts';
import { blood, dusk, fury, offers, plain, purse, show, terms, unarmoured } from '../src/terms.ts';
import { decodeSave } from '../src/save-format.ts';

const slots = [5, 5, 3, 3, 3, 3];
/** A day on which the wanted terms are offered. */
function ready(term, more = {}) {
  let day = 1;
  while (!offers(day, 0).includes(term)) day++;
  Object.assign(s, newGame(), { created: true, day, hp: 100, fight: null, result: null, gear: [1, 1, 1, 1, 1, 1], owned: Array(6).fill([0, 1]) }, more);
}

test('Her gün olağan maç ve iki ayrı özel sözleşme sunulur', () => {
  const seen = new Set();
  for (let day = 1; day < 40; day++)
    for (let rank = 0; rank < 12; rank++) {
      const list = offers(day, rank);
      assert.equal(list[0], plain);
      assert.equal(new Set(list).size, 3);
      list.forEach((i) => (assert.ok(terms[i]), seen.add(i)));
    }
  assert.equal(seen.size, terms.length);
});

test('Sunulmayan sözleşmeyle dövüş başlamaz ve enerji gitmez', () => {
  ready(show);
  const missing = [...terms.keys()].find((i) => !offers(s.day, 0).includes(i));
  const { energy } = s;
  begin(missing);
  assert.equal(s.fight, null);
  assert.equal(s.energy, energy);
  begin(9);
  assert.equal(s.fight, null);
});

test('Sözleşmeler yazdıkları kuralı uygular', () => {
  ready(blood);
  const base = power();
  begin(blood);
  assert.equal(options()[0][2], Math.ceil(base * 1.25));
  ready(unarmoured);
  begin(unarmoured);
  assert.ok(maxPlate() > 0 && armor() > 0);
  assert.equal(plate(), 0);
  assert.equal(options('l')[3][4], rival().atk);
  assert.equal(fury(dusk, 5, true), 1);
  assert.equal(fury(dusk, 7, true), 1.3);
  assert.equal(fury(dusk, 7, false), 1);
  assert.equal(fury(plain, 50, true), 1);
});

test('Kese ve şöhret sözleşmeye göre verilir, sıkıcı gösteri yarım öder', () => {
  assert.deepEqual(purse(plain, 100, 10, 0), { gold: 100, fame: 10, dull: false });
  assert.deepEqual(purse(show, 100, 10, 3), { gold: 140, fame: 15, dull: false });
  assert.deepEqual(purse(show, 100, 10, 2), { gold: 70, fame: 15, dull: true });
  ready(show);
  const pay = rival().gold;
  begin(show);
  s.fight.hp = 1;
  resolveTurn(0, () => 0);
  assert.equal(s.result.gold, Math.round(pay * 0.7));
  assert.equal(s.result.dull, true);
  assert.equal(s.result.fame, 15);
});

test('Sözleşme kayıtta kalır, eski ve bozuk kayıt ayırt edilir', () => {
  ready(blood);
  begin(blood);
  const text = JSON.stringify(s);
  assert.equal(decodeSave(text, slots).fight.term, blood);
  const old = JSON.parse(text);
  delete old.fight.term;
  assert.equal(decodeSave(JSON.stringify(old), slots).fight.term, undefined);
  old.fight.term = terms.length;
  assert.throws(() => decodeSave(JSON.stringify(old), slots));
});
