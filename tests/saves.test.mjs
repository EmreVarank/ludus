import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gear } from '../src/rules.ts';
import { newGame } from '../src/save-format.ts';
import { openSave, saveKey } from '../src/save-store.ts';

const slots = gear.map((items) => items.length);
const key = saveKey + '-corrupt';
const hero = { ...newGame(), created: true, name: 'Ömer', day: 5, level: 3, gold: 471, love: -5 };
const text = JSON.stringify(hero);
function session(raw, previous) {
  const data = new Map(previous);
  if (raw !== null) data.set(saveKey, raw);
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const open = () => openSave(slots, () => storage);
  return { open, data, storage };
}

test('Bozuk JSON aynen ayrılır, yeniden yükleme ve otomatik kayıt aslına dokunmaz', () => {
  for (const raw of ['', ' {x\n', 'null', '[]', '{}', '"ludus"']) {
    const { data, open } = session(raw);
    const store = open();
    assert.equal(store.issue, 'damaged');
    assert.equal(store.damaged, raw);
    assert.equal(store.save(hero), false);
    assert.equal(data.get(saveKey), raw);
    assert.equal(data.get(key), raw);
    assert.equal(open().backup, key);
    assert.equal(data.size, 2);
  }
});
test('Farklı bozuk kayıtlar birbirini ezmez, onaylı kurtarmadan sonra ham veri kalır', () => {
  const { open, data } = session('ikinci', [[key, 'ilk']]);
  const store = open();
  assert.equal(store.backup, key + '-2');
  assert.equal(store.replace(text), true);
  assert.equal(store.issue, null);
  assert.deepEqual(open().initial, hero);
  assert.equal(data.get(key), 'ilk');
  assert.equal(data.get(key + '-2'), 'ikinci');
});
test('Hatalı alanlar, geçersiz indeksler ve görüntülenecek HTML reddedilir', () => {
  const { open, data } = session(text);
  const store = open();
  for (const patch of [
    { gear: null },
    { gear: [0, 8, 0, 0, 0, 0] },
    { gear: [-1, 0, 0, 0, 0, 0] },
    { gear: [1, 0, 0, 0, 0, 0] },
    { owned: null },
    { owned: [[0], [0], [0, 3], [0], [0], [0]] },
    { stat: [0, 1] },
    { stat: undefined },
    { gold: '500' },
    { day: 0 },
    { hp: 0 },
    { level: -1 },
    { xp: 1e20 },
    { edition: 4 },
    { hair: 4 },
    { look: 1.2 },
    { origin: 8 },
    { features: { ...hero.features, tint: 6 } },
    { bonds: [0, 0, 6] },
    { jobs: null },
    { log: ['<img>'] },
    { name: '<b>O</b>' },
    { follow: { day: 6, id: 100 } },
    { result: { win: true } },
    { shift: { type: 10 } },
    { fight: { plan: 'z' } },
    { news: { change: '<x>', outcome: '', leveled: false } },
  ]) {
    const bad = JSON.stringify({ ...hero, ...patch });
    assert.throws(() => store.replace(bad), undefined, JSON.stringify(patch));
    assert.equal(data.get(saveKey), text);
    const broken = session(bad);
    assert.equal(broken.open().issue, 'damaged');
    assert.equal(broken.data.get(key), bad);
  }
  assert.equal(data.size, 1);
  assert.deepEqual(store.initial, hero);
});
test('Okuma engelinde kayıt yazılmaz, yedeğe yer yoksa onay bile aslını ezmez', () => {
  let readsDenied = true;
  const { storage, data } = session('bozuk');
  const store = openSave(slots, () => {
    if (readsDenied) throw Error();
    return storage;
  });
  readsDenied = false;
  assert.equal(store.issue, 'unreadable');
  assert.equal(store.save(hero), false);
  assert.equal(store.replace(text), false);
  const write = storage.setItem;
  storage.setItem = () => {
    throw Error('quota');
  };
  const full = openSave(slots, () => storage);
  assert.equal(full.backup, null);
  assert.equal(full.replace(text), false);
  assert.equal(data.get(saveKey), 'bozuk');
  storage.setItem = write;
  assert.equal(full.replace(text), true);
  assert.equal(data.get(key), 'bozuk');
});
test('Doğrulama yazmaz, kota hatası ve başka sekmenin değişikliği önceki veriyi korur', () => {
  const { open, storage, data } = session(text);
  const store = open();
  const other = JSON.stringify({ ...hero, day: 6 });
  assert.equal(store.parse(other).day, 6);
  assert.equal(data.get(saveKey), text);
  const write = storage.setItem;
  storage.setItem = () => {
    throw Error('full');
  };
  assert.equal(store.replace(other), false);
  assert.equal(store.issue, 'write');
  assert.equal(data.get(saveKey), text);
  storage.setItem = write;
  assert.equal(store.save(hero), true);
  assert.equal(store.issue, null);
  data.set(saveKey, other);
  assert.equal(store.save(hero), false);
  assert.equal(store.issue, 'changed');
  assert.equal(data.get(saveKey), other);
});
test('Eski dövüş, yarım vardiya, eşya ve olaylar dışa aktarımdan geri gelir', () => {
  const shift = {
    type: 1,
    round: 1,
    score: 0,
    errors: 2,
    total: 1,
    feedback: 'Hazır.',
    orders: [
      [1, 2],
      [0, 1, 1],
      [1, 3, 1, 0],
    ],
    plate: [1],
    sizes: [
      [2, 3, 7],
      [3, 5, 11],
      [3, 4, 10],
    ],
  };
  const fight = {
    hp: 15,
    turn: 3,
    cast: false,
    focus: 2,
    words: 'Sıra sende.',
    used: true,
    plan: 'h',
    next: 'g',
  };
  const save = {
    ...hero,
    shift,
    fight,
    gear: [0, 2, 0, 0, 0, 0],
    owned: [[0], [0, 2], [0], [0], [0], [0]],
    follow: { day: 6, id: 2 },
    met: 5,
    storyCount: 1,
    news: { outcome: 'Kese', change: '−5 sevgi', leveled: false },
  };
  const { open } = session(null);
  const store = open();
  assert.equal(store.replace(JSON.stringify(save)), true);
  assert.deepEqual(open().initial, save);
  for (const patch of [
    { shift: { ...shift, round: 3 } },
    { shift: { ...shift, plate: [] } },
    { shift: { ...shift, orders: null } },
    { fight: { ...fight, plan: 'x' } },
    { fight: { ...fight, focus: 6 } },
  ]) {
    assert.throws(() => store.replace(JSON.stringify({ ...save, ...patch })));
    assert.deepEqual(open().initial, save);
  }
});
test('İlk 3. sürümde görünüm alanı yoksa eski yüz korunur, ikinci yükleme puan vermez', () => {
  const old = { ...hero, look: 2, hair: 2, points: 3 };
  delete old.features;
  const { open } = session(JSON.stringify(old));
  const store = open();
  assert.equal(store.issue, null);
  assert.equal(store.initial.features.face, 3);
  assert.equal(store.initial.features.tint, 2);
  assert.equal(store.initial.points, 3);
  assert.equal(store.save(store.initial), true);
  assert.deepEqual(open().initial, store.initial);
});
test('Yükleme ile onay arasında silinen ham yedek yeniden korunmadan ana kayıt değişmez', () => {
  const { open, data, storage } = session('hasarlı');
  const store = open();
  data.delete(key);
  const set = storage.setItem;
  storage.setItem = (k, v) => {
    if (k === key) throw Error('full');
    set(k, v);
  };
  assert.equal(store.replace(text), false);
  assert.equal(data.get(saveKey), 'hasarlı');
  storage.setItem = set;
  assert.equal(store.replace(text), true);
  assert.equal(data.get(key), 'hasarlı');
});
test('Sonuç yüklenince ödül tekrar eklenmez', () => {
  const result = {
    win: true,
    xp: 60,
    gold: 55,
    fame: 10,
    levels: 1,
    boss: false,
    r: { name: 'Niko' },
    turn: 4,
    msg: 'Kazandın.',
  };
  const save = { ...hero, result, rank: 1 };
  const { open } = session(JSON.stringify(save));
  const store = open();
  assert.equal(store.save(store.initial), true);
  assert.deepEqual(open().initial, save);
});
