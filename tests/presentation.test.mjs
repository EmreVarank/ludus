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

// Play a real turn so the presentation is checked against the rules, not against invented numbers.
function turn(index, plan, change = () => {}) {
  resetSave();
  s.hp = 70;
  begin();
  s.fight.plan = plan;
  s.fight.focus = 5;
  change();
  const fx = resolveTurn(index, () => 0.999);
  return { fx, ...exchange(index, plan, fx, !!s.result?.win) };
}
const outcome = ({ shots }) =>
  shots.map((a) => [a.move, a.flip, a.exposed, a.beats.map((b) => [b.type, b.target])]);

test('Ağır vuruş savunmayı kırınca blok değil açık darbe görünür', () => {
  const broken = turn(1, 'g');
  assert.ok(broken.fx.hit > turn(1, 'h').fx.hit);
  assert.deepEqual(outcome(broken), [['heavy', false, true, [['blade', 1]]]]);
  assert.equal(broken.beats[0].amount, broken.fx.hit);
});

test('Savunmayı kıran ağır vuruş dövüşü bitirdiğinde de açık darbe görünür', () => {
  const final = turn(1, 'g', () => (s.fight.hp = 5));
  assert.ok(s.result.win);
  assert.deepEqual(outcome(final), [['heavy', false, true, [['blade', 1]]]]);
  assert.equal(final.beats[0].amount, 5);
});

test('Hızlı vuruş savunmaya takılır ve blok görünür', () => {
  assert.deepEqual(outcome(turn(0, 'g')), [['quick', false, false, [['block', 1]]]]);
});

test('Savuşturma hızlı ve delici saldırıyı tutmaz, tam hasar açık darbe olarak görünür', () => {
  for (const plan of ['l', 'p']) {
    const missed = turn(2, plan);
    // Healing never softens a blow, so it gives the full damage of the same attack.
    assert.equal(missed.fx.damage, turn(3, plan).fx.damage);
    assert.ok(missed.fx.damage > 0);
    assert.deepEqual(outcome(missed), [['quick', true, true, [['blade', 0]]]], plan);
    assert.equal(missed.beats[0].amount, missed.fx.damage);
  }
});

test('Tutmayan savuşturma yenilgi getirdiğinde de açık darbe görünür', () => {
  const lost = turn(2, 'l', () => (s.hp = 3));
  assert.equal(s.result.win, false);
  assert.deepEqual(outcome(lost), [['quick', true, true, [['blade', 0]]]]);
  assert.equal(lost.beats[0].amount, 3);
});

test('Savuşturma ağır saldırıyı tutar, blok ve karşı saldırı görünür', () => {
  const held = turn(2, 'h');
  assert.equal(held.fx.damage, 0);
  assert.deepEqual(outcome(held), [
    [
      'parry',
      false,
      false,
      [
        ['block', 0],
        ['blade', 1],
      ],
    ],
  ]);
});

const guards = ({ shots }) => shots.map((a) => [a.action ?? a.strike, a.flip, a.guard]);

test('Rakibin hızlı, ağır ve delici saldırısı sahnede ayırt edilir', () => {
  for (const [plan, strike, move] of [
    ['l', 'quick', 'quick'],
    ['h', 'heavy', 'heavy'],
    ['p', 'pierce', 'quick'],
  ]) {
    const blow = turn(0, plan).shots[1];
    assert.deepEqual([blow.strike, blow.move, blow.flip], [strike, move, true], plan);
  }
});

test('Oyuncunun hızlı ve ağır saldırısı kendi türünü taşır', () => {
  assert.equal(turn(0, 'g').shots[0].strike, 'quick');
  assert.equal(turn(1, 'g').shots[0].strike, 'heavy');
});

test('Savuşturma çekimi karşılanan saldırının türünü taşır', () => {
  assert.equal(turn(2, 'h').shots[0].strike, 'heavy');
  assert.equal(turn(2, 'l').shots[0].strike, 'quick');
  assert.equal(turn(2, 'p').shots[0].strike, 'pierce');
});

test('Savunmanın tutması, kırılması ve kaçırılması ayrı görünür', () => {
  assert.deepEqual(guards(turn(0, 'g')), [['quick', false, 'held']]);
  assert.deepEqual(guards(turn(1, 'g')), [['heavy', false, 'broken']]);
  assert.deepEqual(guards(turn(2, 'h')), [['heavy', false, 'held']]);
  assert.deepEqual(guards(turn(2, 'l')), [['quick', true, 'missed']]);
  assert.deepEqual(guards(turn(2, 'p')), [['pierce', true, 'missed']]);
});

test('Savunmayan hedefe vurulan darbede savunma görünmez', () => {
  for (const index of [0, 1])
    assert.deepEqual(
      turn(index, 'l').shots.map((a) => a.guard),
      ['none', 'none'],
    );
});

test('Merhem kullanılırken rakibin savunması görünür, savunmuyorsa görünmez', () => {
  const heal = () => (s.salve = 1);
  const guarded = turn(3, 'g', heal);
  assert.ok(guarded.fx.healed > 0);
  assert.deepEqual(guards(guarded), [['salve', false, 'held']]);
  assert.deepEqual(guards(turn(3, 'l', heal)), [
    ['salve', false, 'none'],
    ['quick', true, 'none'],
  ]);
});

test('Ay Işığı rakibin savunmasını aşar', () => {
  const moon = () => (s.stat[7] = 1);
  const guarded = turn(4, 'g', moon);
  assert.ok(guarded.fx.hit > 0);
  assert.deepEqual(guards(guarded), [['moon', false, 'missed']]);
  assert.equal(turn(4, 'l', moon).shots[0].guard, 'none');
});

test('İki taraf da savununca savunma tutar', () => {
  assert.deepEqual(guards(turn(2, 'g')), [['brace', false, 'held']]);
});

test('Merhem, büyü ve karşılıklı savunma çekimleri saldırı türü taşımaz', () => {
  const ready = () => {
    s.salve = 1;
    s.stat[7] = 1;
  };
  for (const index of [2, 3, 4]) {
    const [shot] = turn(index, 'g', ready).shots;
    assert.ok(shot.action);
    assert.ok(!('strike' in shot), shot.action);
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
