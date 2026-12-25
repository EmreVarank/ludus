import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exchange } from '../src/arena/exchange.ts';
import { street } from '../src/city/life.ts';
import { begin, resolveTurn, resetSave, s } from '../src/rules.ts';

test('Beş hamle ve dört rakip planında sahne olayları can değişimiyle birebir uyuşur', () => {
  for (const plan of ['l', 'h', 'g', 'p'])
    for (let i = 0; i < 5; i++) {
      resetSave();
      s.stat[7] = 1;
      s.hp = 70;
      begin();
      s.fight.plan = plan;
      const before = [s.hp, s.fight.hp];
      const fx = resolveTurn(i);
      const { duration, beats, shots } = exchange(i, plan, fx, !!s.result?.win);
      let previous = -1;
      for (const beat of beats) {
        assert.ok(previous < beat.at && beat.at < duration);
        assert.ok(
          shots.some(
            (shot) =>
              shot.beats.includes(beat) && shot.start <= beat.at && beat.at < shot.start + shot.length,
          ),
        );
        previous = beat.at;
        before[beat.target] += beat.type === 'heal' ? beat.amount : -beat.amount;
      }
      assert.deepEqual(before, [s.hp, s.fight.hp]);
      if (plan === 'g') assert.ok(beats.every((b) => b.target === 1 || b.type === 'heal'));
    }
});

test('Savuşturmada önce rakip vurur, sonra oyuncu karşılık verir', () => {
  const seq = exchange(2, 'h', { hit: 22, damage: 0, critical: true, healed: 0 }, true);
  assert.equal(seq.shots[0].flip, false);
  assert.deepEqual(
    seq.beats.map((b) => [b.type, b.target, b.amount, b.critical]),
    [
      ['block', 0, 0, false],
      ['blade', 1, 22, true],
    ],
  );
});

test('Bitirici darbede tekrar saldırı ve fazladan hasar yok', () => {
  for (const i of [0, 1, 4]) {
    const seq = exchange(i, 'l', { hit: 7, critical: false, damage: 0, healed: 0 }, true);
    assert.equal(seq.shots.length, 1);
    assert.equal(seq.beats.length, 1);
    assert.equal(seq.beats[0].target, 1);
  }
});

test('Meydanın nüfusu gece azalır, şöhretle artar ve yürüyüş kesintisiz sürer', () => {
  const day = street(0, false, 0, false).length;
  assert.ok(street(0, true, 0, false).length < day);
  assert.ok(street(0, false, 160, false).length > day);
  assert.equal(street(0, false, 0, true).length, day + 1);
  for (let t = 0; t < 80; t += 0.2) {
    const next = street(t + 1 / 60, false, 200, true);
    street(t, false, 200, true).forEach((a, i) => {
      assert.ok(Object.values(a).every(Number.isFinite));
      assert.ok(Math.hypot(a.x - next[i].x, a.y - next[i].y) < 2);
      assert.ok(next[i].phase >= a.phase);
    });
  }
});
