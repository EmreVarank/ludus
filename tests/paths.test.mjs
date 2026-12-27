import { test } from 'node:test';
import assert from 'node:assert/strict';
import { s, newGame, begin, options, resolveTurn, maxPlate, note, study, forget, perkPoints, plate, poise } from '../src/rules.ts';
import { bash, breath, darling, earned, eye, headsman, opener, paths, reachable, sand, sound, stand, steps, strap, wall, whirl, scent } from '../src/paths.ts';
import { decodeSave } from '../src/save-format.ts';
import { exchange } from '../src/arena/exchange.ts';
import { fallbackEvents } from '../src/arena/fallback.ts';

const slots = [5, 5, 3, 3, 3, 3];
/** A learned step and everything below it. */
const upTo = (...ids) => ids.flatMap((id) => Array.from({ length: (id % steps) + 1 }, (_, t) => id - (id % steps) + t));
function duel(perks = [], fight = {}, more = {}) {
  Object.assign(s, newGame(), { created: true, level: 24, hp: 150, rank: 3, fight: null, result: null, perks, gear: [2, 1, 1, 1, 1, 1], owned: Array(6).fill([0, 1, 2]), known: undefined, fates: undefined }, more);
  begin();
  Object.assign(s.fight, { focus: 5 }, fight);
}
const calm = () => 0.99;

test('Adımlar sırayla ve seviye kadar açılır, unutmak para ister', () => {
  duel();
  s.fight = null;
  Object.assign(s, { level: 5, gold: 100, perks: undefined });
  assert.equal(perkPoints(), 2);
  assert.equal(study(bash), false);
  assert.ok(study(wall) && study(bash));
  assert.equal(study(sand), false);
  assert.deepEqual(s.perks, [wall, bash]);
  assert.ok(forget());
  assert.deepEqual([s.gold, s.perks], [40, []]);
  assert.equal(forget(), false);
  s.fight = {};
  assert.equal(study(wall), false);
  s.fight = null;
  assert.equal(paths.flatMap((p) => p.perks).length, 12);
  assert.equal(earned(1), 0);
  for (const bad of [-1, 12, 1.5, NaN]) assert.equal(reachable([], bad), false);
});

test('Bilinmeyen hamleler kullanılamaz ve sıra numaraları kaymaz', () => {
  duel();
  assert.equal(options().length, 4);
  for (const i of [4, 5, 6, 7]) assert.equal(resolveTurn(i, calm), undefined);
  duel([sand]);
  assert.equal(options().length, 8);
  assert.equal(options()[4], undefined);
  assert.equal(options()[7][0], 'Kum savur');
  assert.equal(resolveTurn(6, calm), undefined);
});

test('Kalkan darbesi hasarı yarılar, dengeyi sarsar ve kalkan ister', () => {
  const full = (duel([], { plan: 'h' }), options('h')[1][4]);
  duel(upTo(bash), { plan: 'h' });
  assert.equal(options('h')[5][4], Math.ceil(full / 2));
  const fx = resolveTurn(5, calm);
  assert.equal(fx.damage, Math.ceil(full / 2));
  assert.equal(poise()[1], 1);
  duel(upTo(bash), {}, { gear: [2, 1, 1, 1, 1, 0] });
  assert.equal(resolveTurn(5, calm), undefined);
});

test('Kasırga her plana aynı hasarı verir, kum bir kez savrulur', () => {
  duel(upTo(whirl));
  assert.equal(new Set(['l', 'h', 'g', 'p'].map((p) => options(p)[6][2])).size, 1);
  duel([sand], { plan: 'h' });
  const full = options('h')[0][4];
  const fx = resolveTurn(7, calm);
  assert.equal(fx.hit, 0);
  assert.equal(fx.damage, Math.ceil(full * 0.4));
  assert.equal(poise()[1], 2);
  assert.equal(resolveTurn(7, calm), undefined);
});

test('Edilgen adımlar yazdıklarını yapar', () => {
  const bare = (duel(), maxPlate());
  duel(upTo(strap));
  assert.equal(maxPlate(), Math.round(bare * 1.25));
  assert.equal(options('l')[2][4], Math.ceil(options('l')[1][4] * 0.7));
  duel(upTo(darling));
  assert.equal(s.fight.crowd, 2);
  duel();
  const blind = note();
  duel(upTo(eye));
  assert.notEqual(note(), blind);
  duel([opener]);
  const first = options()[0][2];
  s.fight.turn = 2;
  assert.ok(first > options()[0][2] * 1.45);
  duel(upTo(whirl), { stagger: true, poise: [3, 0] });
  const plain = options()[1][2];
  s.perks = upTo(headsman);
  assert.ok(options()[1][2] > plain * 1.2);
  // Balance lost to a quick blow, with and without the second wind.
  for (const [perks, focus] of [[[], 0], [upTo(breath), 2]]) {
    duel(perks, { plan: 'l', poise: [1, 3], focus: 5 });
    resolveTurn(1, calm);
    assert.equal(s.fight.focus, focus);
  }
  duel(upTo(scent), { plan: 'g', hp: 60 });
  assert.equal(resolveTurn(0, () => 0.2).critical, true);
});

test('Son siper bir kez kurtarır, ikinci ölümcül darbe yener', () => {
  duel(upTo(stand), { plan: 'h', plate: 0 }, { hp: 2 });
  s.hp = 2;
  assert.equal(resolveTurn(0, calm).stood, true);
  assert.equal(s.hp, 1);
  assert.ok(s.fight.stood && plate() === 0);
  s.fight.plan = 'h';
  resolveTurn(0, calm);
  assert.equal(s.result.win, false);
});

test('Yeni hamlelerin animasyonu kural sonucunu gösterir, 2D yedekle aynı sayıda vuruş yapar', () => {
  for (const [i, perks] of [[5, upTo(bash)], [6, upTo(whirl)], [7, [sand]]])
    for (const plan of ['l', 'h', 'g', 'p']) {
      duel(perks, { plan });
      const fx = resolveTurn(i, calm);
      const { beats } = exchange(i, plan, fx, false);
      const sum = (side) => beats.filter((b) => b.target === side).reduce((n, b) => n + b.amount, 0);
      assert.deepEqual([sum(1), sum(0)], [fx.hit, fx.damage], i + plan);
      const flat = fallbackEvents(i, plan, fx, false).filter((e) => e.kind !== 'heal');
      assert.deepEqual(flat.map((e) => [1 - e.side, e.amount]), beats.map((b) => [b.target, b.amount]), i + plan);
    }
});

test('Yollar kayıtta kalır, eski kayıt açılır, bozuk olan reddedilir', () => {
  duel(upTo(bash), { plan: 'l' });
  const text = JSON.stringify(s);
  assert.deepEqual(decodeSave(text, slots).perks, [wall, bash]);
  const save = (perks) => JSON.stringify({ ...JSON.parse(text), perks });
  assert.equal(decodeSave(save(undefined), slots).perks, undefined);
  for (const bad of [[bash], [0, 0], [12], ['0'], {}, null]) assert.throws(() => decodeSave(save(bad), slots), JSON.stringify(bad));
  assert.equal(sound([0, 1, 2], 4), false);
});
