import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exchange } from '../src/arena/exchange.ts';
import { fallbackEvents } from '../src/arena/fallback.ts';
import { decodeSave } from '../src/save-format.ts';
import { excitement, plating, platesOf, quirks, shaken, tendency, traits } from '../src/tactics.ts';
import * as R from '../src/rules.ts';

const { s: first, gear, foes } = R;
const slots = gear.map((slot) => slot.length);
function duel(rank = 0, change = {}, fight = {}) {
  R.resetSave();
  Object.assign(R.s, { created: true, rank, stat: [4, 6, 0, 2, 0, 0, 0, 1] }, change);
  R.s.hp = R.maxHp();
  R.begin();
  Object.assign(R.s.fight, { focus: 5 }, fight);
  return R.s;
}
const play = (move, plan) => {
  if (plan) R.s.fight.plan = plan;
  return R.resolveTurn(move, () => 0.999);
};
const reload = () => decodeSave(JSON.stringify(R.s), slots);

test('Her silahın ve rakibin açıklaması var', () => {
  assert.ok(first);
  assert.equal(traits.length, gear[0].length);
  assert.equal(quirks.length, foes.length);
});

test('Doğru karşılık rakibin, yanlış karşılık oyuncunun dengesini sarsar', () => {
  assert.deepEqual(shaken(0, 'l'), { foe: 1, hero: 0 });
  assert.deepEqual(shaken(1, 'g'), { foe: 2, hero: 0 });
  assert.deepEqual(shaken(2, 'h'), { foe: 2, hero: 0 });
  assert.deepEqual(shaken(0, 'h'), { foe: 0, hero: 1 });
  assert.deepEqual(shaken(1, 'p'), { foe: 0, hero: 1 });
  assert.deepEqual(shaken(1, 'g', 4), { foe: 3, hero: 0 });
  assert.equal(shaken(0, 'g', 3, true).foe, 1);
  for (const move of [0, 1, 2, 3, 4]) assert.deepEqual(shaken(move, 's'), { foe: 0, hero: 0 });
});

test('Dengesi bozulan rakip bir tur vuramaz, bitirici açılır ve sonra toparlanır', () => {
  const s = duel(5);
  play(2, 'h');
  const fx = play(0, 'l');
  assert.equal(fx.broke, 1);
  assert.equal(s.fight.stagger, true);
  assert.equal(reload().fight.stagger, true);
  const [, finish] = R.options();
  assert.equal(finish[0], 'Bitirici');
  assert.ok(finish[2] > R.power() * 2.25);
  const { previous } = s.fight;
  const end = play(1);
  assert.deepEqual([end.plan, end.damage, end.finisher], ['s', 0, true]);
  assert.equal(s.fight.stagger, false);
  assert.equal(s.fight.previous, previous);
  assert.equal(R.poise()[1], 3);
  assert.equal(R.options()[1][0], 'Ağır vur');
});

test('Sersem turda her hamlenin sahnesi can değişimiyle uyuşur ve rakip vurmaz', () => {
  for (let i = 0; i < 5; i++) {
    const s = duel(5, {}, { stagger: true, poise: [3, 0] });
    s.hp -= 60;
    const before = [s.hp, s.fight.hp];
    const fx = play(i);
    const { beats } = exchange(i, fx.plan, fx, false);
    for (const b of beats) before[b.target] += b.type === 'heal' ? b.amount : -b.amount;
    assert.deepEqual(before, [s.hp, s.fight.hp]);
    assert.ok(beats.every((b) => b.target === 1 || b.type === 'heal'));
    assert.ok(fallbackEvents(i, 's', fx, false).every((e) => e.side === 0));
  }
});

test('Oyuncu dengesini kaybedince turunu değil 2 odağını kaybeder', () => {
  const s = duel(5, {}, { poise: [1, 3], focus: 3 });
  play(2, 'l');
  assert.equal(s.fight.focus, 3 + 2 - 2);
  assert.equal(R.poise()[0], 3);
  assert.match(s.fight.words, /Dengen bozuldu/);
});

test('Coşku çeşitlilikle artar, tekrarla düşer ve ödülü dövüşte bir kez verir', () => {
  assert.equal(excitement(2, 0, 0, false), 1);
  assert.equal(excitement(2, 1, 0, true), 4);
  assert.equal(excitement(5, 1, 0, true), 5);
  assert.equal(excitement(0, 0, 0, false), 0);
  assert.equal(excitement(3, 3, 0, false), 3);
  const s = duel(3, {}, { focus: 1, crowd: 4, last: 0 });
  const fx = play(2, 'h');
  assert.equal(fx.cheer, '+2 odak');
  assert.equal(s.fight.focus, 5);
  assert.match(s.fight.words, /Tribün coştu! \+2 odak/);
  assert.equal(reload().fight.boon, 'focus');
  R.s.fight.crowd = 5;
  assert.equal(play(0, 'l').cheer, undefined);
});

test('Odağı dolu oyuncuya tribün altın sözü verir, ödül boşa gitmez', () => {
  const s = duel(3, {}, { crowd: 4, focus: 5, last: 0 });
  assert.equal(play(2, 'h').cheer, 'Kazanırsan +%25 altın');
  assert.equal(s.fight.boon, 'gold');
  assert.equal(s.fight.focus, 5);
});

test('Oynanan her tur geçerli bir kayıt bırakır', () => {
  let seed = 7;
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 240; n++) {
    duel(n % 12, { fates: [0, 1, 2, 1, 2, 1] });
    while (R.s.fight) {
      R.resolveTurn(Math.floor(roll() * 5), roll);
      reload();
    }
    if (R.judge(n % 2)) reload();
  }
});

test('Tribünün altın ödülü yalnız galibiyette ve tam %25 eklenir', () => {
  for (const win of [true, false]) {
    const s = duel(3, {}, { boon: 'gold' });
    const { gold } = R.rival();
    if (win) s.fight.hp = 1;
    else s.hp = 1;
    play(0, 'h');
    assert.equal(s.result.gold, win ? Math.round(gold * 1.25) : 10);
  }
});

test('Yenilen rakibin kaderi bir kez seçilir, sevgiyi ve sonraki karşılaşmayı değiştirir', () => {
  for (const [choice, wish, love, gold] of [
    [0, 'spare', 5, 0],
    [0, 'show', 5, 0],
    [1, 'show', -5, 10],
    [1, 'spare', -5, 10],
  ]) {
    const s = duel(3, {}, { hp: 1, crowd: wish === 'spare' ? 4 : 0 });
    play(0, 'l');
    assert.equal(s.result.fate, 'ask');
    assert.equal(s.result.wish, wish);
    const before = [s.love, s.gold],
      { fame } = s;
    assert.equal(R.judge(choice), true);
    assert.equal(R.judge(choice), false);
    assert.deepEqual([s.love - before[0], s.gold - before[1]], [love, gold]);
    assert.equal(s.fame - fame, (choice ? 'show' : 'spare') === wish ? 5 : 0, 'tribünün istediği şöhret getirir');
    assert.deepEqual(reload().fates, s.fates);
    // The same rival comes back in the next league.
    const { fates } = s;
    const plain = (duel(9), R.rival().atk);
    duel(9, { fates });
    assert.equal(R.poise()[1], choice ? 3 : 2);
    assert.equal(R.rival().atk > plain, !!choice);
  }
});

test('Silah huyları hasarı ve dengeyi gerçekten değiştirir', () => {
  const quick = (weapon, last) => (duel(5, { gear: [weapon, 0, 0, 0, 0, 0], owned: [[0, weapon], [0], [0], [0], [0], [0]] }, { last }), R.options()[0][2]);
  assert.ok(quick(1, 0) > quick(1, 1));
  assert.equal(quick(2, 0), quick(2, 1));
  duel(5, { gear: [2, 0, 0, 0, 0, 0], owned: [[0, 2], [0], [0], [0], [0], [0]] });
  assert.equal(R.options('h')[2][2], Math.ceil(R.power() * 1.2 * 1.35) + 4);
  assert.equal(play(1, 'g').broke, undefined);
  duel(5, { gear: [4, 0, 0, 0, 0, 0], owned: [[0, 4], [0], [0], [0], [0], [0]] });
  assert.equal(play(1, 'g').broke, 1);
});

test('Boran yorulur, Darius kalkanını kaybeder, Selene dengesi tamken sert vurur, Aurelius değişir', () => {
  duel(1, { gear: [0, 0, 0, 0, 0, 0] });
  const fresh = R.options('h')[1][4];
  play(3 - 1, 'h');
  play(2, 'h');
  R.s.fight.stagger = false;
  assert.ok(R.options('h')[1][4] < fresh);
  play(2, 'g');
  assert.equal(R.options('h')[1][4], fresh);

  duel(2, {}, { hp: 5000 });
  for (let i = 0; i < 2; i++) {
    Object.assign(R.s.fight, { focus: 5, stagger: false });
    play(1, 'g');
  }
  assert.equal(R.s.fight.cracks, 2);
  R.s.fight.stagger = false;
  for (const roll of [0, 0.4, 0.7, 0.999]) {
    R.s.fight.stagger = false;
    R.s.hp = R.maxHp();
    assert.notEqual(R.resolveTurn(2, () => roll).plan, 'g');
  }

  duel(3);
  const hard = R.options('l')[2][4];
  R.s.fight.poise = [3, 2];
  assert.ok(R.options('l')[2][4] < hard);

  duel(5, { known: [0, 0, 0, 0, 0, 2] }, { previous: 'h' });
  const calm = R.note();
  R.s.fight.hp = 10;
  assert.notEqual(R.note(), calm);
});

test('Notlar gizli hamleyi sızdırmaz, dövüşerek ve Titus ile gelişir', () => {
  duel(3, {}, { previous: 'g' });
  assert.match(R.note(), /henüz çözmedin/);
  const seen = ['l', 'h', 'g', 'p'].map((plan) => {
    R.s.fight.plan = plan;
    return [R.note(), JSON.stringify(R.options())].join();
  });
  assert.equal(new Set(seen).size, 1);
  R.learn(3, 1);
  assert.match(R.note(), /Gard aldıktan sonra çoğunlukla hızlı vurur\.$/);
  R.learn(3, 2);
  assert.match(R.note(), /%75/);
  assert.equal(R.s.known[3], 2);
  R.s.fight.hp = 1;
  play(0, 'l');
  assert.deepEqual(reload().known, R.s.known);
  // Umbra lies on every third turn, and only then.
  assert.notEqual(tendency('ppplg', 'h', 1, true), tendency('ppplg', 'h', 1));
});

test('Miğfer sert darbede bir kez düşer, kayıtta kalır ve can hesabını değiştirmez', () => {
  const owned = [[0], [0], [0, 2], [0], [0], [0]];
  const s = duel(5, { gear: [0, 0, 2, 0, 0, 0], owned });
  const max = R.maxHp();
  s.hp = Math.ceil(max * 0.36);
  const fx = play(2, 'l');
  assert.deepEqual(fx.bared, [0]);
  assert.equal(R.maxHp(), max);
  assert.deepEqual(reload().fight.bare, [true, false]);
  if (s.fight) assert.deepEqual(play(2, 'g').bared, []);
  duel(5, {}, { hp: 1 });
  assert.deepEqual(play(0, 'l').bared, [1]);
  // Niko fights bareheaded.
  duel(0, {}, { hp: 1 });
  assert.deepEqual(play(0, 'l').bared, []);
});

test('Her zırh parçası seviyesiyle artan zırh puanı verir', () => {
  assert.deepEqual(plating.map((slot) => slot.length), slots);
  assert.equal(platesOf([4, 0, 0, 0, 0, 0]), 0);
  for (const slot of plating.slice(1)) slot.slice(1).forEach((n, i) => assert.ok(n > slot[i]));
});

test('Darbe önce zırhı, zırh bitince canı azaltır ve zırh yeni dövüşte dolar', () => {
  const owned = [[0], [0, 1], [0, 1], [0], [0, 1], [0]];
  const worn = { gear: [0, 1, 1, 0, 1, 0], owned };
  const s = duel(5, worn, { hp: 5000 });
  assert.equal(R.plate(), 6 + 4 + 3);
  let hp = s.hp;
  const first = play(2, 'l');
  assert.deepEqual([first.soaked, R.plate(), hp - s.hp], [13, 0, first.damage - 13]);
  assert.match(s.fight.words, /hasar aldın \(13 zırhtan\)/);
  assert.equal(reload().fight.plate, 0);
  hp = s.hp;
  const next = play(2, 'l');
  assert.deepEqual([next.soaked, hp - s.hp], [0, next.damage]);
  // Healing never mends armour, a new fight does.
  play(3, 'g');
  assert.equal(R.plate(), 0);
  duel(5, worn);
  assert.equal(R.plate(), 13);
  // A weak blow stays in the armour and cannot kill.
  duel(0, worn, { hp: 5000 });
  R.s.hp = 1;
  const { damage, soaked } = play(0, 'l');
  assert.ok(damage > 0 && soaked === damage);
  assert.equal(R.s.hp, 1);
});

test('Can ve zırh birlikte bitince dövüş kaybedilir', () => {
  const s = duel(5, { gear: [0, 1, 0, 0, 0, 0], owned: [[0], [0, 1], [0], [0], [0], [0]] }, { hp: 5000 });
  s.hp = 2;
  const fx = play(2, 'l');
  assert.deepEqual([fx.damage, fx.soaked], [8, 6]);
  assert.equal(s.result.win, false);
});

test('Eski kayıtlı dövüş yeni alanlar olmadan sürer, bozuk alan reddedilir', () => {
  duel(3);
  for (const key of ['poise', 'crowd', 'plate']) delete R.s.fight[key];
  const old = reload();
  Object.assign(R.s, old);
  assert.deepEqual(R.poise(), [3, 3]);
  assert.ok(play(0, 'l'));
  const good = JSON.parse(JSON.stringify(R.s));
  for (const bad of [
    { poise: [4, 0] },
    { poise: [1] },
    { crowd: 6 },
    { boon: 'x' },
    { bare: [1, 0] },
    { stagger: 1 },
    { poise: [0, 3] },
    { poise: [3, 3], stagger: true },
    { poise: [3, 0], stagger: false },
    { cracks: 3 },
    { tired: 4 },
    { plate: -1 },
    { plate: 1.5 },
  ])
    assert.throws(() => decodeSave(JSON.stringify({ ...good, fight: { ...good.fight, ...bad } }), slots));
  duel(3, {}, { hp: 1 });
  play(0, 'l');
  const won = JSON.parse(JSON.stringify(R.s));
  delete won.result.wish;
  assert.throws(() => decodeSave(JSON.stringify(won), slots));
  for (const bad of [{ known: [0] }, { fates: [3, 0, 0, 0, 0, 0] }])
    assert.throws(() => decodeSave(JSON.stringify({ ...good, ...bad }), slots));
});
