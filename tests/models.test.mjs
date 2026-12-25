import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene, ShaderLib } from 'three';
import { carve } from '../src/shops/form.js';
import { keeper } from '../src/shops/keeper.js';
import { bench } from '../src/shops/bench.js';
import { action, contact, rooms } from '../src/shops/action.js';
import { fighter } from '../src/arena/fighter.js';
import { drills, sample, spacing } from '../src/arena/motion.ts';

test('Dükkân malzemesi Three.js yüzeyine doku ve kenar ışığını uygular', () => {
  const part = carve(new Scene(), ({ oval }) => oval('#aaaaaa', [0, 0, 0], [1, 1, 1]));
  const shader = { ...ShaderLib.standard };
  part.children[0].material.onBeforeCompile(shader);
  assert.match(shader.vertexShader, /ludusPosition = transformed;/);
  assert.match(shader.fragmentShader, /float ludusGrain =/);
  assert.match(shader.fragmentShader, /outgoingLight \+= .*ludusFresnel.*;\s*#include <opaque_fragment>/);
});

test('Altı dükkânda model, alet ve el pozları geçerli', () => {
  assert.equal(new Set(rooms).size, 6);
  for (const id of rooms) {
    const scene = new Scene();
    const actor = keeper(scene, id);
    const work = bench(scene, id, actor.arms);
    scene.traverse((o) => {
      if (!o.isMesh) return;
      for (const attr of Object.values(o.geometry.attributes))
        assert.ok(attr.array.every(Number.isFinite), id);
    });
    for (const t of [0, 0.65, contact, 1.25, 2.49, 3, 8]) {
      const p = action(id, t);
      actor.pose(t, p);
      work(p, t);
      scene.updateMatrixWorld();
      scene.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite), id));
      assert.deepEqual(actor.arms[0].hand.position.toArray(), p.left);
      assert.deepEqual(actor.arms[1].hand.position.toArray(), p.right);
    }
    assert.notDeepEqual(action(id, 0), action(id, 0.72));
    assert.equal(Math.abs(action(id, 3).turn), 0);
  }
});

test('Çekiç yüzeyi kızgın levhaya değdiğinde ışık en yüksek düzeye çıkar', () => {
  const p = action('armor', contact);
  const bottom = p.left[1] + 0.292 * Math.cos(p.angle) + 0.0735 * Math.sin(p.angle);
  assert.ok(Math.abs(bottom - (0.043 + 0.023 / 2)) < 0.002);
  assert.equal(action('armor', contact - 0.01).heat, 0);
  assert.equal(p.heat, 1);
  assert.ok(action('armor', contact + 0.7).heat < 0.05);
});

test('Düelloda hamle kolu uzatmaz, arka bacak gövdenin ağırlığını taşır', () => {
  for (const build of [0.9, 1.16]) {
    const pose = fighter(new Scene(), 0, spacing, { build });
    for (const name of Object.keys(drills))
      for (const exposed of [false, true])
        for (let t = 0; t <= drills[name].duration; t += 1 / 40)
          for (const side of [0, 1]) {
            pose(sample(name, t, side, t, exposed), t);
            for (const part of [...pose.arms, ...pose.legs]) {
              assert.ok(
                part.upper.scale.y <= 1.015 && part.lower.scale.y <= 1.015,
                name + ' ' + t + ' ' + part.upper.scale.y,
              );
            }
          }
  }
});
