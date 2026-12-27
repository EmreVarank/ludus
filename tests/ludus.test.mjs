import { test } from 'node:test';
import assert from 'node:assert/strict';

const data = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  value: { getItem: (key) => data.get(key) ?? null, setItem: (k, v) => data.set(k, v) },
  configurable: true,
});
const game = await import('../src/rules.ts');

test('Eski kayıt görünümü, altını ve puanları kaybetmeden yüklenir', async (t) => {
  // The migration uses its own browser state. Restore the first session's snapshot afterwards.
  const original = new Map(data);
  t.after(() => {
    data.clear();
    for (const [key, value] of original) data.set(key, value);
  });
  const old = {
    ...game.newGame(),
    name: 'Emre',
    hair: 2,
    look: 3,
    gold: 432,
    stat: [2, 1],
    gear: [1, 0],
    owned: [[0, 1], [0]],
  };
  delete old.edition;
  delete old.features;
  old.points = 2;
  data.set('ludus-1', JSON.stringify(old));
  const a = await import('../src/rules.ts?migration');
  assert.deepEqual(a.s.features, { face: 2, tone: 1, tint: 2, height: 1, build: 1, beard: 0 });
  assert.equal(a.s.points, 8);
  assert.equal(a.s.stat.length, 8);
  assert.equal(a.s.gear.length, 6);
  a.save();
  const b = await import('../src/rules.ts?reload');
  assert.deepEqual([b.s.name, b.s.look, b.s.hair, b.s.points, b.s.gold], ['Emre', 3, 2, 8, 432]);
});
test('Bozuk ludus-1 ile açılışta save ve resetSave kaydın üstüne yazmaz', async (t) => {
  const original = new Map(data);
  t.after(() => {
    data.clear();
    for (const [k, v] of original) data.set(k, v);
  });
  const raw = '{"gear":';
  data.set('ludus-1', raw);
  const session = await import('../src/rules.ts?broken');
  assert.equal(session.saves.issue, 'damaged');
  assert.equal(session.save(), false);
  session.resetSave();
  assert.equal(data.get('ludus-1'), raw);
  assert.equal(data.get(session.saves.backup), raw);
});
test('Zırh ve şöhret etkileri korunur', () => {
  game.resetSave();
  const { s } = game;
  s.gear[1] = 2;
  s.gear[5] = 1;
  assert.equal(game.armor(), 5);
  const before = game.audience();
  s.fame += 10;
  assert.equal(game.audience(), before + 400);
  assert.equal(game.gatePay(), 2);
});
test('Beş hareket ve dört rakip planında can hesabı', () => {
  for (let i = 0; i < 5; i++)
    for (const plan of ['h', 'g', 'l', 'p']) {
      game.resetSave();
      const { s } = game;
      s.hp = 80;
      s.stat[7] = 1;
      game.begin();
      s.fight.hp = 170;
      s.fight.plan = plan;
      s.fight.focus = 5;
      const { hit, healed, damage } = game.resolveTurn(i);
      assert.equal(s.hp, 80 + healed - damage);
      assert.equal(s.fight.hp, 170 - hit);
      assert.equal(s.fight.turn, 2);
      if (i === 2 && plan === 'h') {
        assert.equal(damage, 0);
        assert.ok(hit > 0);
      }
      if (i === 4) assert.equal(game.resolveTurn(4), undefined);
    }
});
test('Son darbe karşı saldırıyı iptal eder ve sonuç kaydedilir', () => {
  game.resetSave();
  game.begin();
  const { s } = game;
  s.fight.hp = 1;
  s.fight.plan = 'h';
  const fx = game.resolveTurn(0);
  assert.equal(fx.damage, 0);
  assert.equal(s.result.win, true);
  assert.equal(JSON.parse(data.get('ludus-1')).rank, 1);
});
test('Yenilgi oyuncunun eşyalarını silmez', () => {
  game.resetSave();
  game.begin();
  const { s } = game;
  s.gear[0] = 2;
  s.hp = 1;
  s.fight.plan = 'h';
  game.resolveTurn(0);
  assert.equal(s.result.win, false);
  assert.equal(s.hp, 1);
  assert.equal(s.gear[0], 2);
});

test('Dövüş, başladığı vakitte geçer', () => {
  game.resetSave();
  const { s } = game;
  for (const [energy, late, hour] of [
    [6, false, 'day'],
    [5, false, 'day'],
    [4, false, 'evening'],
    [3, false, 'evening'],
    [2, false, 'night'],
    [6, true, 'night'],
  ]) {
    Object.assign(s, { energy, late, fight: null, result: null, hp: game.maxHp() });
    assert.equal(game.fightHour(), hour);
    const shown = { Sabah: 'day', İkindi: 'evening', Gece: 'night' }[game.period()];
    assert.equal(shown, hour, 'şehirde görülen vakit');
    game.begin();
    assert.equal(s.energy, energy - game.fightCost);
    assert.equal(game.fightHour(), hour, 'enerji harcandıktan sonra');
  }
  game.resetSave();
});
