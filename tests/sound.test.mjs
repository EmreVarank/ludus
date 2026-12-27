import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blowOf, cues, kitOf } from '../src/sound/blows.ts';
import { exchange } from '../src/arena/exchange.ts';
import { fallbackEvents } from '../src/arena/fallback.ts';
import { playerOutfit, rivalOutfit } from '../src/appearance.ts';
import { begin, resolveTurn, resetSave, s } from '../src/rules.ts';

const man = { woman: false, shield: false };
const woman = { woman: true, shield: true };
const heard = (blow, kits = [man, woman]) => cues(blow, kits).map((c) => c.sound);

test('Engellenen darbede savunanın kalkanı, kalkan yoksa kılıcı duyulur', () => {
  assert.deepEqual(heard({ target: 0, amount: 0, type: 'block' }), ['kilic']);
  assert.deepEqual(heard({ target: 1, amount: 0, type: 'block' }), ['kalkan']);
});
test('Hasar alan kendi sesiyle bağırır, iyileşme ve boşa giden darbe susar', () => {
  assert.deepEqual(heard({ target: 0, amount: 6, type: 'blade' }), ['isabet', 'erkek']);
  assert.deepEqual(heard({ target: 1, amount: 6, type: 'blade' }), ['isabet', 'kadin']);
  assert.deepEqual(heard({ target: 1, amount: 6, type: 'magic' }), ['kadin']);
  assert.deepEqual(heard({ target: 1, amount: 0, type: 'blade' }), []);
  assert.deepEqual(heard({ target: 0, amount: 9, type: 'heal' }), []);
});
test('Karakterin cinsiyeti ve kalkanı görünümünden okunur', () => {
  resetSave();
  for (const look of [0, 1, 2, 3])
    assert.equal(kitOf(playerOutfit({ ...s, look })).woman, look === 1 || look === 3);
  assert.equal(kitOf(playerOutfit({ ...s, gear: [0, 0, 0, 0, 0, 0] })).shield, false);
  assert.equal(kitOf(playerOutfit({ ...s, gear: [0, 0, 0, 0, 0, 2] })).shield, true);
  assert.deepEqual(kitOf(rivalOutfit(3)), { woman: true, shield: true });
  assert.deepEqual(kitOf(rivalOutfit(0)), { woman: false, shield: false });
});
test('Ton her çalışta az değişir, yön hedefi izler', () => {
  for (const r of [0, 0.5, 1])
    for (const target of [0, 1])
      for (const c of cues({ target, amount: 4, type: 'blade' }, [man, woman], () => r)) {
        assert.ok(Math.abs(c.rate - 1) <= 0.0601 && c.gain > 0 && c.gain <= 1);
        assert.equal(Math.sign(c.pan), target ? 1 : -1);
      }
});
test('Her hamle ve planda 3B ile 2B aynı sesleri verir', () => {
  const kits = [man, woman];
  for (const plan of ['g', 'h', 'l', 'p'])
    for (let move = 0; move < 5; move++) {
      resetSave();
      s.stat[7] = 1;
      s.hp = 70;
      begin();
      s.fight.plan = plan;
      const fx = resolveTurn(move, () => 0.999);
      const won = !!s.result?.win;
      const flat = fallbackEvents(move, plan, fx, won).flatMap((e) => cues(blowOf(e), kits, () => 0.5));
      const { beats } = exchange(move, plan, fx, won);
      assert.deepEqual(flat, beats.flatMap((b) => cues(b, kits, () => 0.5)), move + plan);
      assert.equal(flat.some((c) => c.sound === 'erkek'), fx.damage > 0);
      assert.equal(flat.some((c) => c.sound === 'kadin'), fx.hit > 0);
    }
});
