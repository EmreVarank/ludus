import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitted } from '../src/arena/fitted.js';
import { playerOutfit, rivalOutfit } from '../src/appearance.ts';
import { newGame } from '../src/rules.ts';
import { duel } from '../src/arena/choreography.js';
import { drills } from '../src/arena/motion.ts';
import { model } from './glb-fixture.mjs';

const parts = ['Athlete', 'Harness', 'Locks', 'Eyes'];
const layers = (actor) => {
  const list = [];
  for (const name of parts)
    actor.root.getObjectByName(name)?.traverse((m) => m.isMesh && list.push(m));
  return list;
};

test('Aynı görünüm bir kez hesaplanır, ekipman değişimi yeniden hesaplatmaz', () => {
  let built = 0;
  const style = { skin: '#111111', face: 1, gear: [0, 0, 0, 0, 0, 0] };
  const build = () => ({ n: ++built });
  assert.equal(fitted('deneme', style, build).n, 1);
  assert.equal(fitted('deneme', { ...style, gear: [1, 0, 0, 0, 0, 0] }, build).n, 1);
  assert.equal(fitted('deneme', { ...style, face: 2 }, build).n, 2);
  assert.equal(fitted('başka', style, build).n, 3);
  for (let i = 0; i < 40; i++) fitted('deneme', { ...style, face: 10 + i }, build);
  assert.equal(fitted('deneme', style, build).n, 44, 'eski görünümler bırakılmalı');
});

test('Saklanan görünümden kurulan gladyatör ilkiyle aynıdır ve parçaları paylaşmaz', () => {
  const style = playerOutfit(newGame());
  const [a, b] = [model(style), model(style, 1)];
  const [first, second] = [layers(a), layers(b)];
  assert.equal(first.length, second.length);
  assert.ok(first.length >= 6);
  first.forEach((mesh, i) => {
    const twin = second[i];
    assert.equal(mesh.name, twin.name);
    assert.notEqual(mesh.geometry, twin.geometry);
    assert.notEqual(mesh.material, twin.material);
    assert.equal(mesh.material.onBeforeCompile.toString(), twin.material.onBeforeCompile.toString());
    for (const [key, attribute] of Object.entries(mesh.geometry.attributes)) {
      assert.notEqual(attribute, twin.geometry.attributes[key]);
      assert.deepEqual(attribute.array, twin.geometry.attributes[key].array, mesh.name + ' ' + key);
    }
    if (mesh.isSkinnedMesh) {
      assert.equal(mesh.skeleton, a.body.skeleton);
      assert.equal(twin.skeleton, b.body.skeleton);
    }
  });
  const kept = second.map((m) => m.geometry.attributes.position.array.slice());
  a.release();
  second.forEach((m, i) => assert.deepEqual(m.geometry.attributes.position.array, kept[i]));
  b.release();
});
