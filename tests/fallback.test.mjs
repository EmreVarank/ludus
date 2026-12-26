import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fallbackEvents } from '../src/arena/fallback.ts';
import { exchange } from '../src/arena/exchange.ts';
import { begin, resolveTurn, resetSave, s } from '../src/rules.ts';

for (const plan of ['g', 'l', 'p', 'h']) {
  test('2B ve 3B savunma, hedef ve hasar uyumu · ' + plan, () => {
    for (let move = 0; move < 5; move++) {
      resetSave();
      s.stat[7] = 1;
      s.hp = 70;
      begin();
      s.fight.plan = plan;
      const effect = resolveTurn(move, () => 0.999);
      const won = !!s.result?.win;
      const flat = fallbackEvents(move, plan, effect, won);
      const { beats } = exchange(move, plan, effect, won);
      assert.deepEqual(
        flat
          .filter((e) => e.kind !== 'heal' || e.amount)
          .map((e) => [e.kind === 'heal' ? 0 : 1 - e.side, e.amount, e.guard, e.critical]),
        beats.map((b) => [b.target, b.amount, b.type === 'block', b.critical]),
        'Hamle ' + move,
      );
    }
  });
}

test('2B zamanları, karşı saldırı ve bitirici vuruş korunur', () => {
  const fx = { damage: 7, hit: 12, healed: 0, critical: true };
  const times = (move, plan, won = false, hit = 12) =>
    fallbackEvents(move, plan, { ...fx, hit }, won).map((e) => e.t);
  assert.deepEqual(times(1, 'g'), [0.46]);
  assert.deepEqual(times(0, 'p', true), [0.29]);
  assert.deepEqual(times(2, 'g', false, 0), []);
  assert.deepEqual(times(2, 'h'), [0.43, 0.84]);
  assert.deepEqual(times(2, 'l', false, 0), [0.29]);
  assert.deepEqual(times(2, 'p', false, 0), [0.29]);
  assert.deepEqual(times(3, 'h'), [0.26, 0.28 + 0.65]);
  assert.deepEqual(times(4, 'g'), [0.26, 0.54]);
});
