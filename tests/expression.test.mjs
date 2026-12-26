import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector4 } from 'three';
import { expressionAt } from '../src/arena/expression.js';
import { locks } from '../src/arena/locks.js';

const at = (name, t, clock = t, face = 0) => expressionAt(name, t, clock, face, new Vector4());

test('Göz kırpma poz döngüsünden bağımsızdır, yüzler farklı zamanlarda kırpar', () => {
  for (const t of [2.46, 6.9, 10.24]) {
    assert.equal(at('Display', t % 3.6, t).x, 1);
    assert.equal(at('Display', t % 3.6, t, 1).x, 0);
    assert.equal(at('Idle', 0, t + 0.15).x, 0);
    assert.equal(at('Idle', 0, t + 12.7).x, 1);
  }
});

test('Portrede bakış ve gülümseme değişir, sabit zaman aynı ifadeyi verir', () => {
  const rest = at('Display', 0);
  assert.notEqual(at('Display', 1.5).y, rest.y);
  assert.ok(at('Display', 0.9, 4.5).z > rest.z);
  assert.deepEqual(at('Display', 0), rest);
  assert.equal(at('Idle', 1.5).z, 0);
});

test('Saldırıda gözler açık, darbede ve düşüşte kapalı kalır, sonraki poz nötrdür', () => {
  const state = new Vector4();
  for (const [clip, t] of [
    ['Quick', 0.46],
    ['Heavy', 0.81],
    ['Block', 0.4],
  ]) {
    assert.deepEqual(at(clip, t, 2.46).toArray(), [0, 0, 0, 1]);
  }
  for (const [clip, t] of [
    ['Hit', 0.11],
    ['Fall', 1.2],
  ]) {
    expressionAt(clip, t, t, 0, state);
    assert.deepEqual(state.toArray(), [1, 0, 0, 1]);
    expressionAt('Idle', 0, 0, 0, state);
    assert.deepEqual(state.toArray(), [0, 0, 0, 0]);
  }
  assert.equal(at('Hit', 0.55).w, 0);
});

test('Saç ve sakal yüzeyleri geçerli doku koordinatları ve indisler üretir', () => {
  assert.equal(locks({ cut: 3, beard: 0 }), undefined);
  for (const cut of [0, 1, 2, 3]) {
    const mesh = locks({ cut, beard: 2 });
    const { attributes, index } = mesh.geometry;
    for (const a of Object.values(attributes)) {
      assert.equal(a.count, attributes.position.count);
      assert.ok(a.array.every(Number.isFinite));
    }
    assert.ok(index.array.every((i) => i < attributes.uv.count));
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
});
