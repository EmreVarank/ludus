import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/rules.ts';
import { decodeSave } from '../src/save-format.ts';

const slots = R.gear.map((slot) => slot.length);
function visit(change) {
  R.resetSave();
  Object.assign(R.s, { created: true, day: 3, gold: 100 }, change);
  return R.s;
}

test('Soğuk havuz günde bir kez en fazla 3 enerji verir', () => {
  const s = visit({ energy: 1 });
  assert.equal(R.plunge(), 3);
  assert.deepEqual([s.energy, s.gold], [4, 80]);
  assert.equal(R.plunge(), 0);
  assert.deepEqual([s.energy, s.gold], [4, 80]);
  Object.assign(s, decodeSave(JSON.stringify(s), slots));
  assert.equal(R.canPlunge(), false);
  s.day++;
  assert.equal(R.canPlunge(), true);
});

test('Enerji azamiyi aşmaz, tam enerjide veya altın yetmeyince para gitmez', () => {
  const s = visit({ energy: R.maxEnergy() - 1 });
  assert.equal(R.plunge(), 1);
  assert.equal(s.energy, R.maxEnergy());
  for (const change of [{ energy: R.maxEnergy() }, { energy: 1, gold: 19 }]) {
    const { gold } = visit(change);
    assert.equal(R.plunge(), 0);
    assert.equal(R.s.gold, gold);
    assert.equal(R.s.plunge, undefined);
  }
});

test('Havuz saati geri almaz, harcanan enerji saati yine ilerletir', () => {
  for (const [energy, hour] of [
    [5, 'Sabah'],
    [4, 'İkindi'],
    [2, 'Gece'],
    [0, 'Gece'],
  ]) {
    const s = visit({ energy });
    assert.equal(R.period(), hour);
    assert.ok(R.plunge());
    assert.equal(R.period(), hour);
    if (hour === 'İkindi') {
      s.energy -= 2;
      assert.equal(R.period(), 'Gece');
    }
    // A new morning starts clean.
    Object.assign(s, { day: s.day + 1, energy: R.maxEnergy() });
    assert.equal(R.period(), 'Sabah');
  }
});

test('Eski kayıt açılır, bozuk havuz kaydı reddedilir', () => {
  const s = visit({ energy: 2 });
  assert.ok(decodeSave(JSON.stringify(s), slots));
  for (const plunge of [null, 3, { day: 4, energy: 3 }, { day: 3, energy: 4 }, { day: 3 }])
    assert.throws(() => decodeSave(JSON.stringify({ ...s, plunge }), slots));
});
