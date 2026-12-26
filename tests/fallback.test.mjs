import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fallbackEvents, resumeCanvasTurn } from '../src/arena/fallback.ts';
import { exchange } from '../src/arena/exchange.ts';
import { begin, resolveTurn, resetSave, s } from '../src/rules.ts';

test('WebGL kaybı her temas aralığında aynı turu ve kalan can değişimlerini korur', () => {
  for (const plan of ['g', 'h', 'l', 'p']) {
    for (let move = 0; move < 5; move++) {
      resetSave();
      s.stat[7] = 1;
      s.hp = 70;
      begin();
      s.fight.plan = plan;
      const fx = resolveTurn(move, () => 0.999);
      const saved = structuredClone(s);
      const won = !!s.result?.win;
      const seq = exchange(move, plan, fx, won);
      for (let cursor = 0; cursor <= seq.beats.length; cursor++) {
        const elapsed = seq.beats[cursor - 1]?.at ?? 0;
        const turn = resumeCanvasTurn(move, plan, fx, won, seq, elapsed, cursor, 5000);
        assert.equal(turn.start, 5000 - elapsed * 1000);
        assert.equal(turn.duration, seq.duration);
        assert.deepEqual(
          turn.events.filter((e) => !e.done).map((e) => [e.t, e.amount, e.kind === 'heal' ? 0 : 1 - e.side]),
          seq.beats.slice(cursor).map((b) => [b.at, b.amount, b.target]),
        );
      }
      assert.deepEqual(s, saved);
    }
  }
});

test('Tam canda büyü ve son darbede geçiş fazladan iyileşme veya vuruş üretmez', () => {
  const fx = { hit: 9, damage: 0, healed: 0, critical: false };
  const seq = exchange(4, 'l', fx, true);
  const turn = resumeCanvasTurn(4, 'l', fx, true, seq, 0.7, 1, 1000);
  assert.deepEqual(
    turn.events.map((e) => [e.kind, e.done]),
    [['magic', true]],
  );
});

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
