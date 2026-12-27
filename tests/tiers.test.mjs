import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { model } from './glb-fixture.mjs';
import { tiers, tierOf } from '../src/tiers.ts';
import { playerOutfit } from '../src/appearance.ts';
import { s, gear, newGame, onSale } from '../src/rules.ts';
import { plating, traits } from '../src/tactics.ts';

const dressed = (worn, look = 0) => model(playerOutfit({ ...newGame(), look, gear: worn }));
const metals = (actor) => {
  const found = {};
  actor.root.traverseVisible((o) => {
    if (o.isMesh && o.material.name === 'Bronze') found[o.name.replace(/_\d+$/, '')] = '#' + o.material.color.getHexString();
  });
  return found;
};

test('Yedi seviyenin rengi ayrıdır, satılan her eşyanın bir seviyesi vardır', () => {
  assert.equal(new Set(tiers.map((t) => t.metal)).size, 7);
  assert.equal(new Set(tiers.map((t) => t.name)).size, 7);
  assert.equal(tierOf(0), undefined);
  for (const slot of gear) for (let i = 1; i < slot.length; i++) assert.ok(tierOf(i));
});
test('Aynı seviyedeki parçalar aynı metali taşır', () => {
  for (const look of [0, 1])
    for (const level of [1, 2]) {
      const actor = dressed(Array(6).fill(level), look);
      const found = metals(actor);
      for (const part of ['Manica_l', 'Ocrea_l', 'Caliga_r', 'Clipeus', 'Cingulum', 'Pauldron_r'])
        if (found[part]) assert.equal(found[part], tierOf(level).metal, part + ' ' + level);
      assert.ok(found.Ocrea_l && found.Clipeus);
      actor.release();
    }
  for (const level of [2, 3, 4]) {
    const actor = dressed([0, level, 0, 0, 0, 0]);
    assert.equal(metals(actor).Lorica, tierOf(level).metal);
    actor.release();
  }
});
test('Yuvalar kendi seviyesinde kalır, rakiplerin renkleri değişmez', () => {
  const mixed = dressed([0, 4, 0, 0, 1, 2]);
  const found = metals(mixed);
  assert.deepEqual([found.Lorica, found.Ocrea_l, found.Clipeus], [4, 1, 2].map((i) => tierOf(i).metal));
  mixed.release();
  const rival = model({ ...playerOutfit({ ...newGame(), gear: [0, 4, 2, 0, 1, 2] }), rival: 2 });
  assert.ok(!Object.values(metals(rival)).includes(tierOf(4).metal));
  assert.ok(!rival.helmet.children.some((o) => o.name.startsWith('Helmet-')));
  rival.release();
});
test('Kapalı miğfer kafatasını saklar, gözleri ve üçgen sınırını korur', () => {
  for (const look of [0, 1])
    for (const helm of [1, 2])
      for (let armor = 0; armor < 5; armor++) {
        const actor = dressed([4, armor, helm, 2, 2, 2], look);
        const p = actor.body.geometry.attributes.position;
        let eyes = 0,
          top = 0;
        for (const i of actor.body.geometry.index.array) {
          top = Math.max(top, p.getZ(i));
          if (Math.abs(p.getZ(i) - 1.615) < 0.02 && p.getY(i) < -0.12) eyes++;
        }
        // The bowl closes at 1.602 + 0.157.
        assert.ok(top < 1.7, String(top));
        assert.ok(eyes > 20);
        assert.ok(actor.root.getObjectByName('Eyes').visible);
        let triangles = 0;
        actor.root.traverseVisible((m) => {
          if (m.isMesh) triangles += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
        });
        assert.ok(triangles <= 30000, `${look} ${helm} ${armor}: ${triangles}`);
        actor.release();
      }
});
test('Miğferin geometrisi paylaşılır, bir dövüşçü bırakılınca öbürününki bozulmaz', () => {
  const [a, b] = [dressed([0, 0, 2, 0, 0, 0]), dressed([0, 0, 2, 0, 0, 0])];
  const of = (actor) => actor.helmet.children.find((o) => o.name.startsWith('Helmet-'));
  assert.equal(of(a).geometry, of(b).geometry);
  assert.notEqual(of(a).material, of(b).material);
  let dropped = false;
  of(b).geometry.addEventListener('dispose', () => (dropped = true));
  a.release();
  assert.ok(!dropped);
  assert.ok(new T.Box3().setFromBufferAttribute(of(b).geometry.attributes.position).max.z > 0.15);
  b.release();
});
test('Her yuvada yedi seviye vardır, her seviye öncekinden güçlü ve pahalıdır', () => {
  for (const [slot, list] of gear.entries()) {
    assert.equal(list.length, 8, String(slot));
    assert.equal(plating[slot].length, 8);
    for (let i = 1; i < 8; i++) {
      assert.ok(list[i][1] > list[i - 1][1] && list[i][2] > list[i - 1][2], list[i][0]);
      if (slot) assert.ok(plating[slot][i] > plating[slot][i - 1], list[i][0]);
    }
  }
  assert.equal(traits.length, 8);
});
test('Platin ikinci ligde, elmas üçüncüde, tanrısal dördüncüde satışa çıkar', () => {
  const opens = (rank) => {
    Object.assign(s, newGame(), { rank });
    return [1, 2, 3, 4, 5, 6, 7].filter((i) => onSale(i, 1));
  };
  assert.deepEqual(opens(0), [1, 2, 3, 4]);
  assert.deepEqual(opens(6), [1, 2, 3, 4, 5]);
  assert.deepEqual(opens(12), [1, 2, 3, 4, 5, 6]);
  assert.deepEqual(opens(18), [1, 2, 3, 4, 5, 6, 7]);
});
test('Tam tanrısal takım da üçgen sınırında kalır', () => {
  for (const look of [0, 1])
    for (let armor = 0; armor < 8; armor++) {
      const actor = dressed([7, armor, 7, 7, 7, 7], look);
      let triangles = 0;
      actor.root.traverseVisible((m) => {
        if (m.isMesh) triangles += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3;
      });
      assert.ok(triangles <= 30000, `${look} ${armor}: ${triangles}`);
      actor.release();
    }
});
