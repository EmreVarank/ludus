import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.ts';
import { people } from '../src/people.ts';
import { change, known, meaning, rivals } from '../src/ties.ts';
import { decodeSave } from '../src/save-format.ts';

const { s } = R;
const set = (more = {}) => {
  for (const key of ['ties', 'amends', 'fates']) delete s[key];
  return Object.assign(s, R.newGame(), { created: true, name: 'Ömer', hp: 100, gold: 100 }, more);
};
const load = (more) => decodeSave(JSON.stringify({ ...R.newGame(), created: true, name: 'Ömer', ...more }), R.gear.map((g) => g.length));

test('İyilik bir kişinin gönlünü bir artırır, kötülük bir düşürür, sınırı aşmaz', () => {
  set();
  R.touch({ livia: -1, tullus: 1 });
  assert.deepEqual(s.ties, { livia: -1, tullus: 1 });
  let ties = {};
  for (let i = 0; i < 9; i++) ties = change(ties, { gaius: 1, varro: -1 });
  assert.deepEqual(ties, { gaius: 5, varro: -5 });
  assert.deepEqual(known({ gaius: 0, varro: -5, rufus: 2 }).map(([key]) => key), ['rufus', 'varro']);
  for (const key of Object.keys(people)) for (const n of [-5, -1, 1, 5]) assert.ok(meaning(key, n));
});
test('Dükkân sahibi yalnız kendi fiyatını değiştirir', () => {
  set();
  const plain = [R.price(0, 4), R.price(1, 4)];
  s.ties = { rufus: -2, flora: 3 };
  assert.equal(R.price(0, 4), plain[0]);
  assert.ok(R.price(1, 4) > plain[1]);
  assert.deepEqual([R.fee('flora', 12), R.fee('milo', 15)], [9, 15]);
});
test('Yakın dükkâncı kötü ada aldırmaz, küs olan iyi ada da satmaz', () => {
  set({ rank: 18, love: -40, ties: { rufus: 3 } });
  assert.ok(R.onSale(7, 1));
  assert.ok(!R.onSale(7, 0), 'Bruno hâlâ uzak durur');
  set({ rank: 18, love: 40, ties: { rufus: -3 } });
  assert.ok(!R.onSale(7, 1));
  assert.ok(R.onSale(6, 1) && R.onSale(7, 0));
});
test('Gladyatörler arena dışında yapılanı da hatırlar', () => {
  set({ rank: 3 });
  const { atk } = R.rival();
  s.ties = { selene: -1 };
  assert.equal(R.rival().atk, Math.round(atk * 1.1));
  s.ties = { selene: 1 };
  s.fates = [0, 0, 0, 2, 0, 0];
  assert.equal(R.rival().atk, atk, 'gönül son maçın sonucundan önce gelir');
  R.begin();
  assert.equal(R.poise()[1], 2);
  assert.deepEqual(rivals.map((key) => people[key].name), R.foes.map((f) => f[0]));
});
test('Kırılan gönül günde bir kez alınır, rakiplerinki arenada düzelir', () => {
  set({ ties: { milo: -2, niko: -1, livia: 1 } });
  assert.ok(!R.amend('niko') && !R.amend('livia') && !R.amend('yok'));
  assert.ok(R.amend('milo'));
  assert.ok(!R.amend('milo'));
  assert.deepEqual([s.ties.milo, s.gold], [-1, 90]);
  s.day++;
  assert.ok(R.amend('milo'));
  s.day++;
  s.ties.milo = -1;
  s.gold = 9;
  assert.ok(!R.amend('milo'));
});
test('Gönüller kayıtta kalır, eski ve bozuk kayıtlar ayırt edilir', () => {
  assert.equal(load({}).ties, undefined);
  assert.deepEqual(load({ day: 4, ties: { rufus: -5, gaius: 2 }, amends: 4 }).ties, { rufus: -5, gaius: 2 });
  for (const bad of [{ ties: { kimse: 1 } }, { ties: { rufus: 6 } }, { ties: { rufus: 0.5 } }, { ties: [1] }, { ties: null }, { amends: 9 }])
    assert.throws(() => load(bad), JSON.stringify(bad));
});
test('Taverna kararı ilgili kişilere işler, kırılan susar, iyilik gören hayduttan kaçmaz', async () => {
  const { answer, idle, mealPrice, patrons, scene } = await import('../src/tavern/patrons.ts');
  const at = (name) => patrons.findIndex((p) => p.name === name);
  set({ energy: 6 });
  delete s.tavern;
  assert.equal(mealPrice(), 10);
  assert.match(answer(at('Tullus'), 0).felt, /Livia.*−1.*Tullus.*\+1/);
  assert.deepEqual(s.ties, { livia: -1, tullus: 1 });
  assert.equal(mealPrice(), 14);
  s.ties.marcus = -1;
  assert.match(idle(at('Marcus')), /sözüm yok/);
  s.love = -20;
  assert.equal(scene(at('Kaeso')), null);
  s.ties.kaeso = 1;
  assert.ok(scene(at('Kaeso')));
});
