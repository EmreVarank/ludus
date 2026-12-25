import { test } from 'node:test';
import assert from 'node:assert/strict';
import { begin, foes, maxHp, options, power, resetSave, resolveTurn, s } from '../src/rules.ts';
import { fixed, measure, rotations, scenarios, trial } from '../scripts/balance.mjs';

function duel(rank, previous) {
  resetSave();
  s.rank = rank;
  s.stat[1] = 4;
  s.hp = maxHp();
  begin();
  s.fight.previous = previous;
}

test('Hızlı hamle baskıyı keser, ağır vuruş gardı kırar, savuşturma ağır darbeye karşılık verir', () => {
  duel(5);
  for (const plan of ['l', 'p']) {
    const [quick, heavy, parry, salve] = options(plan);
    assert.ok(quick[4] < parry[4]);
    assert.equal(parry[4], salve[4]);
    assert.equal(parry[2], 0);
    assert.ok(heavy[2] < power());
  }
  const [quick, heavy] = options('g');
  assert.ok(quick[2] < power());
  assert.ok(heavy[2] > options()[1][2]);
  const parry = options('h')[2];
  assert.equal(parry[4], 0);
  assert.ok(parry[2] > 0);
});

test('Rakibin devam hamlesi gizlidir, oyuncunun seçimine göre değişmez ve kesin değildir', () => {
  for (const rank of [2, 3, 4, 5]) {
    for (const previous of ['g', 'l', 'h', 'p']) {
      const moves = new Set();
      for (const roll of [0, 0.25, 0.5, 0.75, 0.999]) {
        const plans = [0, 1, 2].map(move => {
          duel(rank, previous);
          assert.equal(resolveTurn(3, () => assert.fail('Geçersiz seçimde zar atıldı')), undefined);
          assert.equal(s.fight.plan, undefined);
          const { plan } = resolveTurn(move, () => roll);
          assert.equal(s.fight.previous, plan);
          assert.equal(s.fight.plan, undefined);
          return plan;
        });
        assert.equal(new Set(plans).size, 1);
        moves.add(plans[0]);
      }
      assert.ok(moves.size > 1);
      if (previous === 'g') assert.ok(!moves.has('g'));
    }
  }
});

test('Simülasyon tekrarlanabilir ve karakterler yalnızca satın aldıkları ekipmanı kuşanır', () => {
  const cases = scenarios();
  assert.equal(cases.length, 30);
  for (const { hero } of cases) {
    assert.ok(hero.gold >= 0);
    hero.gear.forEach((item, slot) => assert.ok(hero.owned[slot].includes(item)));
  }
  const repeat = () => trial(cases[5], fixed['ağır/savuştur'], 100, 42);
  assert.deepEqual(repeat(), repeat());
});

test('Son üç rakipte her yapıda sabit taktikler %60 altında, durumsal oyun belirgin üstün', () => {
  const { rows } = measure(300, 824);
  for (const row of rows.filter(r => foes.slice(3).some(([name]) => name === r.rakip))) {
    const best = Math.max(...Object.keys(fixed).map(name => row[name]));
    const label = row.rakip + ' ' + row.yapı;
    assert.ok(best <= 60, label + ' sabit ' + best);
    assert.ok(row.durumsal >= best + 15, label + ' durumsal ' + row.durumsal);
  }
});

test('Kısa döngü taramasındaki güçlü açılışlar da sınırda kalır', () => {
  const cycles = rotations();
  for (const scenario of scenarios().filter(c => c.opponent.i >= 3)) {
    for (const key of ['0210-0+', '0110-2+', '0111-2+', '211-0+']) {
      const { wins } = trial(scenario, cycles[key], 500, 1923);
      assert.ok(wins <= 300, scenario.opponent.name + ' ' + scenario.label + ' ' + key);
    }
  }
});
