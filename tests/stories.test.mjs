import { test } from 'node:test';
import assert from 'node:assert/strict';

const data = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  value: { getItem: (key) => data.get(key) ?? null, setItem: (k, v) => data.set(k, v) },
  configurable: true,
});
const game = await import('../src/rules.ts');
const { tales, ordinary, after } = await import('../src/tales.ts');
const { patrons } = await import('../src/tavern/patrons.ts');
const { looks } = await import('../src/tavern/people.js');
const { people } = await import('../src/people.ts');
const { decodeSave } = await import('../src/save-format.ts');

const follows = Object.values(after).flat();
const all = [
  ...tales.map(([name, , , ...choices]) => [name, choices]),
  ...patrons.flatMap((p) => [p.open, ...p.after].map(([, ...choices]) => [p.name, choices])),
].flatMap(([name, choices]) => choices.map((c) => [name + ' · ' + c[0], c]));

test('Kararların dokunduğu herkes tanınır, iyilik ve kötülük kişilere de aynı yönde yansır', () => {
  for (const [where, [, { love = 0 }, , touch]] of all) {
    if (!touch) continue;
    const signs = Object.values(touch);
    assert.ok(signs.length, where);
    for (const key of Object.keys(touch)) assert.ok(Object.hasOwn(people, key), where + ' ' + key);
    assert.ok(signs.every((v) => v === 1 || v === -1), where);
    if (love < 0) assert.ok(signs.includes(-1), where + ' kötülük ama kimse zarar görmüyor');
    if (love > 0) assert.ok(signs.includes(1), where + ' iyilik ama yalnız zarar veriyor');
  }
});
test('İyilik ve kötülük ölçüsü 2 ile 10 arasında kalır', () => {
  for (const [where, [, { love }]] of all)
    if (love !== undefined) assert.ok(Math.abs(love) >= 2 && Math.abs(love) <= 10, where);
});
test('Devam olayları kayıtta geçerlidir, kendiliğinden başlamaz ve hepsine ulaşılır', () => {
  const slots = game.gear.map((g) => g.length);
  const hero = { ...game.newGame(), created: true };
  for (const id of follows) {
    assert.ok(tales[id], String(id));
    assert.ok(!ordinary.includes(id), tales[id][0]);
    const loaded = decodeSave(JSON.stringify({ ...hero, follow: { day: 2, id } }), slots);
    assert.equal(loaded.follow.id, id);
  }
  assert.equal(new Set(ordinary).size, ordinary.length);
  assert.deepEqual([...ordinary, ...follows].sort((a, b) => a - b), tales.map((_, i) => i));
});
test('Her meydan olayında bedelsiz bir seçenek var', () => {
  for (const [name, story, , ...choices] of tales) {
    assert.ok(story.length > 20 && choices.length === 2, name);
    assert.ok(choices.some(([, effect]) => !game.cost(effect)), name);
  }
});
test('Her taverna müşterisinin bir görünüşü ve kişi kaydı var', () => {
  assert.equal(looks.length, patrons.length);
  for (const p of patrons) {
    const key = p.name.toLowerCase();
    assert.equal(people[key]?.name, p.name);
    assert.equal(people[key].job, p.job);
  }
});
