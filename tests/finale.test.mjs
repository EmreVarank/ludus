import { test } from 'node:test';
import assert from 'node:assert/strict';
import { model } from './glb-fixture.mjs';
import { closeness, feat, gloom, landing, pace, roar, tumble } from '../src/arena/finale.ts';
import { playerOutfit, rivalOutfit } from '../src/appearance.ts';
import { newGame } from '../src/rules.ts';

test('Son darbeden önce zaman normal akar, sonra yavaşlar ve düzelir', () => {
  assert.equal(pace(-9), 1);
  assert.equal(pace(-0.01), 1);
  assert.ok(pace(0) < 0.3);
  assert.equal(pace(1), 1);
  assert.equal(closeness(-9), 0);
  assert.ok(closeness(0.1) > 0.95);
  assert.equal(roar(0.1), 0);
  assert.ok(roar(0.4) > 2);
  // The player waits about a second more at the end of a fight, never longer.
  let real = 0;
  for (let t = 0; t < 1.48 + landing; t += 0.001) real += 0.001 / pace(t);
  assert.ok(real < 2.5, String(real));
});

test('Düşen miğfer kafadan başlar, kumun altına inmez ve durur', () => {
  for (const away of [-1, 1]) {
    const start = tumble(0, 1.6, away);
    for (const key of ['x', 'y', 'z', 'spin']) assert.ok(Math.abs(start[key]) < 1e-9);
    for (let t = 0; t < 4; t += 0.02) assert.ok(1.6 + tumble(t, 1.6, away).y > 0.09);
    assert.deepEqual(tumble(5, 1.6, away), tumble(99, 1.6, away));
    assert.equal(Math.sign(tumble(99, 1.6, away).x), away);
  }
});

test('Miğfer çıkınca bütün kafa geri gelir, takılınca eski hâline döner', () => {
  const player = (look, helm) => playerOutfit({ ...newGame(), look, gear: [2, 2, helm, 2, 2, 2] });
  for (const style of [player(0, 1), player(1, 2), rivalOutfit(2), rivalOutfit(4), rivalOutfit(5)]) {
    const actor = model({ ...style, loose: true });
    const plain = model({ ...style, gear: style.gear.map((v, i) => (i === 2 ? 0 : v)) });
    const worn = [...actor.body.geometry.index.array];
    actor.bare(true);
    assert.equal(actor.helmet.visible, false);
    assert.deepEqual([...actor.body.geometry.index.array], [...plain.body.geometry.index.array]);
    assert.deepEqual(actor.body.geometry.attributes.position.array, plain.body.geometry.attributes.position.array);
    let triangles = 0;
    actor.root.traverseVisible((m) => {
      if (m.isMesh) triangles += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
    });
    assert.ok(triangles <= 32500, String(triangles));
    actor.bare(false);
    assert.equal(actor.helmet.visible, true);
    assert.deepEqual([...actor.body.geometry.index.array], worn);
    actor.release();
    plain.release();
  }
});

test('Arena yalnızca büyük vuruşta kararır ve vuruşun adı doğru yazılır', () => {
  const hit = { target: 1, type: 'blade', critical: false, amount: 20 };
  assert.equal(feat(hit, 0, 'l'), '');
  assert.equal(feat({ ...hit, critical: true }, 0, 'l'), 'Kritik vuruş');
  assert.equal(feat(hit, 2, 'h'), 'Karşı saldırı');
  assert.equal(feat(hit, 1, 'g'), 'Gard kırıldı');
  assert.equal(feat(hit, 1, 's', true), 'Bitirici');
  assert.equal(feat(hit, 1, 's', true, true), 'Son darbe');
  // The rival's blows, blocks and salves never stop the show.
  assert.equal(feat({ ...hit, target: 0, critical: true }, 2, 'h'), '');
  assert.equal(feat({ ...hit, type: 'block' }, 2, 'h'), '');
  assert.equal(gloom(-0.3), 0);
  assert.equal(gloom(0.1), 1);
  assert.equal(gloom(0.75), 0);
});
