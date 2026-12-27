import { test } from 'node:test';
import assert from 'node:assert/strict';

const data = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  value: { getItem: (key) => data.get(key) ?? null, setItem: (k, v) => data.set(k, v) },
  configurable: true,
});
const game = await import('../src/rules.ts');
const { patrons, scene, answer, guestsOfDay } = await import('../src/tavern/patrons.ts');
const { shared, compiled } = await import('../src/tavern/shared.ts');

test('Bağlam kopunca o anki ziyaret haber alır, oda sonraki girişte yeniden kurulur', async () => {
  let built = 0,
    lose;
  const open = shared(async (lost) => {
    lose = lost;
    return ++built;
  });
  const heard = [];
  assert.equal(await open(() => heard.push('ilk')), 1);
  assert.equal(await open(() => heard.push('ikinci')), 1, 'oda bir kez kurulur');
  lose();
  assert.deepEqual(heard, ['ikinci']);
  assert.equal(await open(() => heard.push('üçüncü')), 2);
  lose();
  assert.deepEqual(heard, ['ikinci', 'üçüncü']);
});
test('Kurulamayan oda bir sonraki girişte yeniden denenir', async () => {
  let tries = 0;
  const open = shared(async () => {
    if (!tries++) throw new Error('olmadı');
    return 'oda';
  });
  await assert.rejects(open(() => {}));
  assert.equal(await open(() => {}), 'oda');
});
test('Aynı gün tavernaya yeniden girmek müşterileri değiştirmez, akşam yalnızca yenileri gelir', () => {
  game.resetSave();
  const days = new Set(),
    met = new Set();
  for (let day = 1; day <= 60; day++) {
    game.s.day = day;
    const noon = guestsOfDay(5);
    assert.deepEqual(guestsOfDay(5), noon);
    const night = guestsOfDay(9);
    assert.deepEqual(night.slice(0, 5), noon);
    assert.equal(new Set(night.map((g) => g.patron)).size, 9);
    assert.equal(new Set(night.map((g) => g.seat)).size, 9);
    days.add(JSON.stringify(noon));
    for (const g of noon) met.add(g.patron);
  }
  assert.ok(days.size > 50, 'günler birbirinden farklı');
  assert.equal(met.size, patrons.length, 'herkes gündüz de uğrar');
});
test('Seçimden önce yalnızca bedel yazar, kazanç ve kayıp karardan sonra görünür', () => {
  const { cost, payoff } = game;
  assert.equal(cost({ gold: -4, fame: 6 }), payoff({ gold: -4 }));
  assert.equal(cost({ salve: -1, love: 9 }), payoff({ salve: -1 }));
  assert.equal(cost({ energy: -1, gold: 22, fame: 12 }), payoff({ energy: -1 }));
  for (const free of [{ gold: 20, love: -8 }, { love: -6 }, { xp: 9 }, { salve: 2 }]) assert.equal(cost(free), '');
  game.resetSave();
  game.s.gold = 100;
  const tax = patrons.findIndex((p) => p.name === 'Tullus');
  const now = scene(tax);
  assert.ok(now.choices.every((c) => !('change' in c)));
  assert.deepEqual(now.choices.map((c) => c.cost), [payoff({ energy: -1 }), payoff({ energy: -1 })]);
  assert.equal(answer(tax, 0).change, payoff({ gold: 20, love: -8 }), 'sonuç karardan sonra tam yazar');
});
test('Oda, bütün çizim programları derlenmeden çizilmez ve beklerken oyunu kilitlemez', async () => {
  let left = 3,
    pauses = 0;
  const getUniforms = () => {};
  const programs = [{ isReady: () => true, getUniforms }, { isReady: () => left <= 0, getUniforms }];
  const pause = async () => {
    pauses++;
    left--;
  };
  assert.equal(await compiled(programs, () => false, pause), true);
  assert.equal(left, -2, 'üç yoklama ve iki program için oyuna sıra verilir');
  assert.equal(pauses, 5);
});
test('Hazır programlar tek karede değil, birer birer kullanıma açılır', async () => {
  const order = [];
  const program = (name) => ({ isReady: () => true, getUniforms: () => order.push(name) });
  const pause = async () => order.push('kare');
  assert.equal(await compiled([program('a'), program('b')], () => false, pause), true);
  assert.deepEqual(order, ['a', 'kare', 'b', 'kare']);
});
test('Beklerken bırakılan bir program kullanıma açılmaz', async () => {
  const gone = { isReady: () => true, getUniforms: assert.fail };
  const programs = [{ isReady: () => true, getUniforms: () => programs.pop() }, gone];
  assert.equal(await compiled(programs, () => false, async () => {}), true);
});
test('Derleme sürerken bağlam koparsa bekleme biter', async () => {
  let gone = false;
  const pause = async () => {
    gone = true;
  };
  assert.equal(await compiled([{ isReady: () => null, getUniforms: assert.fail }], () => gone, pause), false);
});
